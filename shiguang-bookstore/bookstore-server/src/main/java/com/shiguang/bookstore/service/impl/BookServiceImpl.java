package com.shiguang.bookstore.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.shiguang.bookstore.common.exception.BusinessException;
import com.shiguang.bookstore.common.result.PageResult;
import com.shiguang.bookstore.common.utils.ExcelUtils;
import com.shiguang.bookstore.mapper.BookMapper;
import com.shiguang.bookstore.mapper.CategoryMapper;
import com.shiguang.bookstore.pojo.dto.BookQueryDTO;
import com.shiguang.bookstore.pojo.dto.BookSavePayload;
import com.shiguang.bookstore.pojo.entity.Book;
import com.shiguang.bookstore.pojo.entity.Category;
import com.shiguang.bookstore.pojo.vo.BookDetailVO;
import com.shiguang.bookstore.pojo.vo.BookExportQueryVO;
import com.shiguang.bookstore.pojo.vo.BookImportErrorVO;
import com.shiguang.bookstore.pojo.vo.BookImportResultVO;
import com.shiguang.bookstore.pojo.vo.BookVO;
import com.shiguang.bookstore.pojo.vo.Result;
import com.shiguang.bookstore.service.BookService;
import jakarta.servlet.http.HttpServletResponse;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.streaming.SXSSFSheet;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.Collectors;


@Service
public class BookServiceImpl implements BookService {

    @Autowired
    private BookMapper bookMapper;

    @Autowired
    private CategoryMapper categoryMapper;

    /** 封面落盘目录（yml: app.cover-dir，与 WebMvcConfig 资源映射共用） */
    @Value("${app.cover-dir:./uploads/covers}")
    private String coverDir;

    /*定义所需列号常量*/
    private static final int ISBN_COL = 0;
    private static final int TITLE_COL = 1;
    private static final int AUTHOR_COL = 2;
    private static final int PUBLISHER_COL = 3;
    private static final int PUBLISHYEAR_COL = 4;
    private static final int CATEGORY_ID_COL = 5;
    private static final int TAGS_COL = 6;
    private static final int PRICE_COL = 7;
    private static final int STOCKBORROW_COL = 8;
    private static final int STOCKSALE_COL = 9;
    private static final int DESCRIPTION_COL = 10;
    private static final int COVER_COL = 11;

    /** 封面允许的扩展名白名单（大小写不敏感） */
    private static final List<String> COVER_EXTS = List.of("jpg", "jpeg", "png", "webp");

    //TODO 使用POI的 XSSF_API 实现读取Excel文件，并写入DB
    @Override
    public Result<BookImportResultVO> importData(MultipartFile file) {
        /*定义请求体所需属性*/
        int total = 0;
        int successCount = 0;
        int failCount = 0;
        List<BookImportErrorVO> errors = new ArrayList<>();
        Set set = new HashSet();//<--防止重复

        //使用XSSF接口读取Excel文件
        try {
            Workbook wb = new XSSFWorkbook(file.getInputStream());//读入Excel文件
            Sheet sheet = wb.getSheetAt(0);//获取第一张表
            for (int i = 1; i <= sheet.getLastRowNum(); i++){//从第二行到最后一行
                Row row = sheet.getRow(i);
                if (row == null) continue;//防止读中间空白行
                try {
                    Book book = new Book();
                    //ISBN、TITLE为空提示
                    String isbn = ExcelUtils.getString(row, ISBN_COL);
                    String title = ExcelUtils.getString(row, TITLE_COL);
                    book.setIsbn(isbn);
                    book.setTitle(title);

                    if (isbn == null || isbn.equals("")) throw new BusinessException("存在 ISBN 为空的单元格，请填充！");
                    if (title == null || title.equals("")) throw new BusinessException("存在 标题 为空的单元格，请填充！");
                    if(!set.add(book)) throw new BusinessException("单次上传不应有多行重复一个ISBN");//<--防止ISBN重复

                    book.setAuthor(ExcelUtils.getString(row , AUTHOR_COL));
                    book.setPublisher(ExcelUtils.getString(row, PUBLISHER_COL));
                    book.setPublishYear(ExcelUtils.getInt(row, PUBLISHYEAR_COL));
                    book.setCategoryId(ExcelUtils.getLong(row, CATEGORY_ID_COL));
                    book.setTags(ExcelUtils.getString(row, TAGS_COL));
                    //book.setPrice(BigDecimal.valueOf(ExcelUtils.getDouble(row, 7)));//TODO 有大问题：如果返回null，valueOf()接得住吗？
                    book.setPrice(ExcelUtils.getBigDecimal(row, PRICE_COL).setScale(2, RoundingMode.HALF_UP));//TODO 规定小数仅两位、且四舍五入，防止单元格数据中填写多位小数
                    book.setStockBorrow(ExcelUtils.getInt(row, STOCKBORROW_COL));
                    book.setStockSale(ExcelUtils.getInt(row, STOCKSALE_COL));
                    book.setDescription(ExcelUtils.getString(row, DESCRIPTION_COL));
                    book.setCover(ExcelUtils.getString(row, COVER_COL));

                    //将一条book记录写入DB
                    bookMapper.upsertByIsbn(book);

                    //更新请求体参数
                    successCount++;
                } catch (Exception e) {//TODO 因为超出最大row数，从而走catch，但catch依然调用row
                    //记录错误(捕捉try内throw)
                    errors.add(new BookImportErrorVO(
                            i+1,//i定为0基，i+1为行数正确口头表示
                            ExcelUtils.getString(row,ISBN_COL),
                            ExcelUtils.getString(row,TITLE_COL),
                            e.getMessage()
                    ));
                    failCount++;
                }
                total++;
            }
        } catch (IOException e) {
            return Result.fail("Excel文件解析失败！");
        }

        //封装响应体
        BookImportResultVO bookImportResultVO = new BookImportResultVO();
        bookImportResultVO.setTotal(total);
        bookImportResultVO.setSuccessCount(successCount);
        bookImportResultVO.setFailCount(failCount);
        bookImportResultVO.setErrors(errors);

        return new Result<>(0, "success", bookImportResultVO);
    }

    /* 导出表头（列 0-10 与导入解析严格同构：简介在 10；封面URL 固定最后一列，导入不解析，保证"导出→编辑→回导"不串列） */
    private static final String[] EXPORT_HEADERS = {
            "ISBN", "书名", "作者", "出版社", "出版年",
            "分类ID", "标签", "价格", "可借库存", "可售库存",
            "简介", "封面URL"
    };

    /* 列宽（单位：字符，写入时 ×256 转 POI 单位），参照 data/图书数据集.xlsx；封面URL 无参照取 30 */
    private static final int[] COLUMN_WIDTHS = {
            18, 28, 14, 18, 10, 8, 22, 10, 10, 10, 45, 30
    };

    @Override
    public void exportData(BookExportQueryVO query, HttpServletResponse response) {
        //1. 查询数据
        LambdaQueryWrapper<Book> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Book::getIsDeleted, 0);   //逻辑删除不导出

        if (query != null) {//TODO 这是一个值得深究的动态查询方式，不管是条件导出，还是用户查询指定类型的图书，或是AI建议
            String keyword = trimToNull(query.getKeyword());
            if (keyword != null) {
                wrapper.and(w -> w.like(Book::getTitle, keyword)
                        .or().like(Book::getAuthor, keyword)
                        .or().like(Book::getIsbn, keyword));
            }
            if (query.getCategoryId() != null) {
                wrapper.eq(Book::getCategoryId, query.getCategoryId());
            }
            if (trimToNull(query.getStatus()) != null) {
                wrapper.eq(Book::getStatus, query.getStatus());
            }
            if (Boolean.TRUE.equals(query.getLowStock())) {
                // 任一库存低于预警阈值即视为低库存（字段间比较需用原生 SQL，LambdaQueryWrapper 的 lt 只支持字段 vs 值）
                wrapper.and(w -> w.apply("stock_borrow < warning_threshold")
                        .or().apply("stock_sale < warning_threshold"));
            }
        }

        List<Book> books = bookMapper.selectList(wrapper);
        List<Category> categories = categoryMapper.selectList(null);

        //2. 写 Excel（SXSSF 流式写，防大结果集 OOM）
        try (Workbook wb = new SXSSFWorkbook(100)) {
            SXSSFSheet sheet = (SXSSFSheet) wb.createSheet("表1");

            //2.1 表头（样式/行高/冻结 参照 data/图书数据集.xlsx）
            Row header = sheet.createRow(0);
            header.setHeightInPoints(16.5f);
            CellStyle headerStyle = buildHeaderStyle(wb);
            for (int i = 0; i < EXPORT_HEADERS.length; i++) {
                Cell c = header.createCell(i);
                c.setCellValue(EXPORT_HEADERS[i]);
                c.setCellStyle(headerStyle);
            }
            sheet.createFreezePane(0, 1);   //冻结首行：下拉滚动时表头常驻
            applyColumnWidths(sheet, EXPORT_HEADERS.length);   //先设列宽，批注框估算高度时才能读到真实宽度

            //批注
            addComment(wb, header.getCell(0), "必填。ISBN 是系统识别同一本书的唯一依据，改 ISBN 等于新建一本书。第 1 行是表头，请勿删除、改名或调整列顺序(注意编辑该单元格保持文本类型)");
            addComment(wb, header.getCell(1), "必填。请勿为空");
            addComment(wb, header.getCell(5), buildCategoryMap(categories));   //运营填分类 ID 时的对照表
            addComment(wb, header.getCell(11), "URL非运营人员填写，无值代表无封面");

            //2.2 数据行（简介在 10、封面URL 在 11，与导入列位对齐）
            CellStyle[] ds = buildDataStyles(wb);   //[0]文本左对齐 [1]价格右对齐 [2]数值居中
            for (int i = 0; i < books.size(); i++) {
                Row row = sheet.createRow(i + 1);
                Book b = books.get(i);
                setCell(row, 0, b.getIsbn(), ds[0]);
                setCell(row, 1, b.getTitle(), ds[0]);
                setCell(row, 2, b.getAuthor(), ds[0]);
                setCell(row, 3, b.getPublisher(), ds[0]);
                setCell(row, 4, b.getPublishYear(), ds[0]);
                setCell(row, 5, b.getCategoryId(), ds[0]);
                setCell(row, 6, b.getTags(), ds[0]);
                setCell(row, 7, b.getPrice(), ds[1]);
                setCell(row, 8, b.getStockBorrow(), ds[2]);
                setCell(row, 9, b.getStockSale(), ds[2]);
                setCell(row, 10, b.getDescription(), ds[0]);
                setCell(row, 11, b.getCover(), ds[0]);
            }

            //3. 设置响应头，触发浏览器下载
            String fileName = URLEncoder.encode("图书导出_" + System.currentTimeMillis() + ".xlsx", StandardCharsets.UTF_8);
            response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            response.setHeader("Content-Disposition", "attachment; filename*=UTF-8''" + fileName);
            response.setCharacterEncoding("UTF-8");

            //4. 写入响应流（SXSSF 写完要 dispose 临时文件，try-with-resources 会调 close → 内部 dispose）
            try (OutputStream out = response.getOutputStream()) {
                wb.write(out);
                out.flush();
            }
        } catch (IOException e) {
            //响应头已发，无法再走 Result 包装；写错误标记到响应
            throw new RuntimeException("Excel 导出失败: " + e.getMessage(), e);
        }
    }

    @Override
    public void exportTemplate(HttpServletResponse response) {
        List<Category> categories = categoryMapper.selectList(null);
        //写 Excel（模板仅表头 + 填写规则批注，不含示例数据——防止模板被直接上传时示例行入库）
        try (Workbook wb = new SXSSFWorkbook(100)) {
            SXSSFSheet sheet = (SXSSFSheet) wb.createSheet("图书导入模板");

            //表头 = 导入解析的 11 列

            Row header = sheet.createRow(0);
            header.setHeightInPoints(16.5f);
            CellStyle headerStyle = buildHeaderStyle(wb);
            for (int i = 0; i < EXPORT_HEADERS.length; i++) {
                Cell c = header.createCell(i);
                c.setCellValue(EXPORT_HEADERS[i]);
                c.setCellStyle(headerStyle);
            }
            sheet.createFreezePane(0, 1);   //冻结首行：下拉滚动时表头常驻
            applyColumnWidths(sheet, EXPORT_HEADERS.length);   //先设列宽，批注框估算高度时才能读到真实宽度

            //批注
            addComment(wb, header.getCell(0), "必填。10 或 13 位纯数字，系统按 ISBN 识别同一本书：已存在则更新并累加库存。第 1 行是表头，请勿删除、改名或调整列顺序(注意编辑该单元格保持文本类型)");
            addComment(wb, header.getCell(1), "必填。请勿为空");
            addComment(wb, header.getCell(5), buildCategoryMap(categories));   //运营填分类 ID 时的对照表
            addComment(wb, header.getCell(11), "URL非运营人员填写，无值代表无封面");

            //设置响应头，触发浏览器下载
            String fileName = URLEncoder.encode("图书导入模板.xlsx", StandardCharsets.UTF_8);
            response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            response.setHeader("Content-Disposition", "attachment; filename*=UTF-8''" + fileName);
            response.setCharacterEncoding("UTF-8");

            //写入响应流
            try (OutputStream out = response.getOutputStream()) {
                wb.write(out);
                out.flush();
            }
        } catch (IOException e) {
            throw new RuntimeException("Excel 导出失败: " + e.getMessage(), e);

        }
    }

    @Override
    public PageResult<BookVO> pageBook(BookQueryDTO query) {
        /* ---- 1. 分页参数兜底：query 参数缺失时 int 原始类型默认为 0，非法值统一回到默认 ---- */
        int pageNum = query.getPage() <= 0 ? 1 : query.getPage();
        int pageSize = (query.getPageSize() <= 0 || query.getPageSize() > 100) ? 10 : query.getPageSize();

        /* ---- 2. 动态查询条件：有值才拼接（实体未配 @TableLogic，逻辑删除需显式过滤） ---- */
        LambdaQueryWrapper<Book> wrapper = new LambdaQueryWrapper<Book>()
                .eq(Book::getIsDeleted, 0);

        // keyword：书名 / ISBN / 作者 模糊匹配。
        // 三个 OR 必须包进 and(w -> ...)，否则 or 会"逃逸"到外层，与 categoryId/status 组合时把整条 WHERE 串坏
        String keyword = trimToNull(query.getKeyword());
        if (keyword != null) {
            wrapper.and(w -> w.like(Book::getTitle, keyword)
                    .or().like(Book::getIsbn, keyword)
                    .or().like(Book::getAuthor, keyword));
        }

        // categoryId：精确匹配。前端传的是字符串，转 Long；非数字直接忽略该条件（避免 500）
        String categoryId = trimToNull(query.getCategoryId());
        if (categoryId != null) {
            try {
                wrapper.eq(Book::getCategoryId, Long.valueOf(categoryId));
            } catch (NumberFormatException ignored) {
            }
        }

        // status：精确匹配（ON_SHELF / OFF_SHELF）
        String status = trimToNull(query.getStatus());
        if (status != null) {
            wrapper.eq(Book::getStatus, status);
        }

        /* ---- 3. 排序：本店入库时间倒序（新品在前），id 兜底保证同值时翻页顺序稳定 ---- */
        wrapper.orderByDesc(Book::getPurchaseDate).orderByDesc(Book::getId);

        /* ---- 4. 分页执行：PaginationInnerInterceptor 负责拼 LIMIT/OFFSET，wrapper 必须传进来 ---- */
        IPage<Book> result = bookMapper.selectPage(new Page<>(pageNum, pageSize), wrapper);

        /* ---- 5. 实体 → VO：补 categoryName，tags 由逗号字符串还原成数组 ---- */
        Map<Long, String> categoryNames = loadCategoryNames(result.getRecords());
        List<BookVO> list = result.getRecords().stream()
                .map(book -> toVO(book, categoryNames.get(book.getCategoryId())))
                .toList();
        return new PageResult<>(result.getTotal(), pageNum, pageSize, list);
    }

    @Override
    public BookDetailVO getBook(long id) {
        Book book = bookMapper.selectById(id);
        if (book == null || !Objects.equals(book.getIsDeleted(), 0)) throw new BusinessException(2001, "图书不存在或已删除");
        Category category = book.getCategoryId() == null ? null : categoryMapper.selectById(book.getCategoryId());

        BookDetailVO vo = new BookDetailVO();
        copyBaseFields(book, vo, category == null ? null : category.getName());
        vo.setDescription(book.getDescription());
        vo.setCatalog(book.getCatalog());
        vo.setTrialContent(book.getTrialContent());
        vo.setWarningThreshold(book.getWarningThreshold());
        vo.setPurchaseDate(book.getPurchaseDate());
        return vo;
    }

    @Override
    public BookVO updateBook(long id, BookSavePayload payload) {
        if (payload == null || payload.getTitle() == null || payload.getTitle().isBlank()) {
            throw new BusinessException("书名不可为空");
        }
        Book book = toEntity(payload);
        book.setId(id);
        int i = bookMapper.updateById(book);
        if (i == 0) throw new BusinessException("图书不存在");
        // 以落库后的实体为准：payload 中未传的字段（如 categoryId）不会覆盖旧值，回显必须读库
        Book saved = bookMapper.selectById(id);
        return toVO(saved, getCategoryName(saved.getCategoryId()));
    }

    @Override
    public BookVO addBook(BookSavePayload payload) {
        if (payload == null || payload.getIsbn() == null || payload.getIsbn().isBlank()) {
            throw new BusinessException("ISBN不可为空");
        }
        if (payload.getTitle() == null || payload.getTitle().isBlank()) {
            throw new BusinessException("书名不可为空");
        }
        Book book = toEntity(payload);
        if (book.getPrice() == null || book.getPrice().signum() < 0) throw new BusinessException(400, "价格必须大于等于 0");
        if (book.getCategoryId() == null || bookMapper.countValidCategory(book.getCategoryId()) == 0)
            throw new BusinessException(400, "分类不存在或已停用");
        book.setStatus(book.getStatus() == null ? "ON_SHELF" : book.getStatus());
        book.setIsDeleted(0);
        int i = bookMapper.insert(book);
        if (i == 0) throw new BusinessException("新增图书失败");
        return toVO(book, getCategoryName(book.getCategoryId()));
    }

    @Override
    public void updateStatus(long id, String status) {
        if (!List.of("ON_SHELF", "OFF_SHELF").contains(status)) throw new BusinessException(400, "图书状态无效");
        Book current = bookMapper.selectById(id);
        if (current == null || !Objects.equals(current.getIsDeleted(), 0)) throw new BusinessException(2001, "图书不存在或已删除");
        Book update = new Book();
        update.setId(id);
        update.setStatus(status);
        bookMapper.updateById(update);
    }

    @Override
    public void deleteBook(long id) {
        Book current = bookMapper.selectById(id);
        if (current == null || !Objects.equals(current.getIsDeleted(), 0)) throw new BusinessException(2001, "图书不存在或已删除");
        if (bookMapper.countActiveBorrows(id) > 0 || bookMapper.countOpenOrderItems(id) > 0)
            throw new BusinessException(2103, "图书存在未归还借阅或未完成订单，不能删除");
        Book update = new Book();
        update.setId(id);
        update.setIsDeleted(1);
        bookMapper.updateById(update);
    }

    private String getCategoryName(Long categoryId) {
        if (categoryId == null) return null;
        Category category = categoryMapper.selectById(categoryId);
        return category == null ? null : category.getName();
    }

    /* ---------- 实体 ↔ VO 转换（契约边界） ---------- */

    private BookVO toVO(Book book, String categoryName) {
        BookVO vo = new BookVO();
        copyBaseFields(book, vo, categoryName);
        return vo;
    }

    /** BookVO 与 BookDetailVO 共用的基础字段拷贝 */
    private void copyBaseFields(Book book, BookVO vo, String categoryName) {
        vo.setId(book.getId());
        vo.setIsbn(book.getIsbn());
        vo.setTitle(book.getTitle());
        vo.setAuthor(book.getAuthor());
        vo.setPublisher(book.getPublisher());
        vo.setPublishYear(book.getPublishYear());
        vo.setCategoryId(book.getCategoryId());
        vo.setCategoryName(categoryName);
        vo.setTags(splitTags(book.getTags()));
        vo.setCover(book.getCover());
        vo.setPrice(book.getPrice());
        vo.setStockBorrow(book.getStockBorrow());
        vo.setStockSale(book.getStockSale());
        vo.setStatus(book.getStatus());
        vo.setAvgRating(book.getAvgRating());
        vo.setReviewCount(book.getReviewCount());
    }

    private Book toEntity(BookSavePayload payload) {
        Book book = new Book();
        book.setIsbn(payload.getIsbn());
        book.setTitle(payload.getTitle());
        book.setAuthor(payload.getAuthor());
        book.setPublisher(payload.getPublisher());
        book.setPublishYear(payload.getPublishYear());
        book.setCategoryId(payload.getCategoryId());
        book.setTags(joinTags(payload.getTags()));
        book.setCover(payload.getCover());
        book.setDescription(payload.getDescription());
        book.setCatalog(payload.getCatalog());
        book.setTrialContent(payload.getTrialContent());
        book.setPrice(payload.getPrice());
        book.setStockBorrow(payload.getStockBorrow());
        book.setStockSale(payload.getStockSale());
        book.setWarningThreshold(payload.getWarningThreshold());
        book.setStatus(payload.getStatus());
        return book;
    }

    /** 当前页的分类 id 去重后批量查一次，避免逐条查询造成 N+1 */
    private Map<Long, String> loadCategoryNames(List<Book> books) {
        List<Long> ids = books.stream()
                .map(Book::getCategoryId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (ids.isEmpty()) {
            return Map.of();
        }
        return categoryMapper.selectList(new LambdaQueryWrapper<Category>().in(Category::getId, ids))
                .stream()
                .collect(Collectors.toMap(c -> c.getId().longValue(), Category::getName));
    }

    /** 契约数组 → DB 逗号字符串 */
    private static String joinTags(List<String> tags) {
        if (tags == null || tags.isEmpty()) return null;
        String joined = tags.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.joining(","));
        return joined.isEmpty() ? null : joined;
    }

    /** DB 逗号字符串 → 契约数组；空值返回空数组，保证 JSON 类型稳定 */
    private static List<String> splitTags(String tags) {
        if (tags == null || tags.isBlank()) return List.of();
        return Arrays.stream(tags.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    @Override
    public Result<String> uploadCover(MultipartFile file, String id) {
        if (file == null || file.isEmpty()) {
            return Result.fail("未收到图片文件");
        }
        // id 清洗：主键只可能是纯数字，多余字符一律剔除，防路径穿越与非法文件名
        String cleanId = id == null ? "" : id.replaceAll("[^0-9]", "");
        if (cleanId.isEmpty()) {
            return Result.fail("缺少条目 id：新增图书请先保存，再进入编辑页上传封面");
        }
        // 扩展名取自原文件名并过白名单，拒绝可执行/未知类型
        String original = file.getOriginalFilename();
        if (original == null || !original.contains(".")) {
            return Result.fail("文件缺少扩展名，无法识别图片格式");
        }
        String ext = original.substring(original.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        if (!COVER_EXTS.contains(ext)) {
            return Result.fail("仅支持 jpg / jpeg / png / webp 格式");
        }
        try {
            Path dir = Paths.get(coverDir).toAbsolutePath().normalize();
            Files.createDirectories(dir);
            // 同一本书重复上传 = 直接覆盖旧封面（幂等）；按 id 命名，改 ISBN 不产生孤儿文件
            Path target = dir.resolve(cleanId + "." + ext);
            file.transferTo(target.toFile());
            return Result.success("/covers/" + cleanId + "." + ext);
        } catch (IOException e) {
            return Result.fail("封面保存失败：" + e.getMessage());
        }
    }

    /* ---- 工具方法 ---- */

    /**
     * 给单元格挂批注。必须同时设起点和终点坐标，否则除第一个外全部不显示。
     * Excel 不会在显示时自适应批注框，尺寸由 anchor 终点坐标决定——这里按文字量估算高度。
     */
    private static void addComment(Workbook wb, Cell cell, String text) {
        Sheet sheet = cell.getSheet();
        int col = cell.getColumnIndex();
        int row = cell.getRowIndex();

        //框宽固定跨两列，按两列实际宽度估算每行容纳的字符数（中文按双宽折算）
        int widthChars = (sheet.getColumnWidth(col) + sheet.getColumnWidth(col + 1)) / 256;
        int charsPerLine = Math.max(8, (int) (widthChars / 2.2));

        int lines = 0;
        for (String line : text.split("\n")) {
            lines += Math.max(1, (int) Math.ceil(line.length() / (double) charsPerLine));
        }

        ClientAnchor anchor = wb.getCreationHelper().createClientAnchor();
        anchor.setCol1(col);
        anchor.setRow1(row);
        anchor.setCol2(col + 2);                                        //终点：右移两列（框宽）
        anchor.setRow2(row + Math.min(Math.max(lines, 2), 25) + 1);     //终点：估算行数（2~25 行）+ 1 行余量

        Comment comment = sheet.createDrawingPatriarch().createCellComment(anchor);
        comment.setString(wb.getCreationHelper().createRichTextString(text));
        cell.setCellComment(comment);
    }

    /** 分类 ID→名称映射，换行分隔，供运营填分类 ID 时对照 */
    private static String buildCategoryMap(List<Category> categories) {
        String map = categories.stream()
                .map(c -> c.getId() + " = " + c.getName())
                .collect(Collectors.joining("\n"));
        return "分类对照（填写第 6 列时参考）：\n" + map;
    }

    private static String trimToNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private static void setCell(Row row, int col, Object value, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellStyle(style);
        if (value == null) {
            return; //空 cell
        }
        if (value instanceof Number n) {
            cell.setCellValue(n.doubleValue());
        } else if (value instanceof BigDecimal bd) {
            cell.setCellValue(bd.doubleValue());
        } else {
            cell.setCellValue(value.toString());
        }
    }

    /** 列宽写死（字符 ×256 = POI 单位），参照 data/图书数据集.xlsx */
    private static void applyColumnWidths(Sheet sheet, int cols) {
        for (int i = 0; i < cols && i < COLUMN_WIDTHS.length; i++) {
            sheet.setColumnWidth(i, COLUMN_WIDTHS[i] * 256);
        }
    }

    /** 表头样式：微软雅黑 11 号加粗白字 + 4472C4 蓝底 + 居中换行 + 细边框 */
    private static CellStyle buildHeaderStyle(Workbook wb) {
        Font font = wb.createFont();
        font.setFontName("微软雅黑");
        font.setFontHeightInPoints((short) 11);
        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());

        CellStyle style = wb.createCellStyle();
        style.setFont(font);
        if (style instanceof XSSFCellStyle xs) {   //精确还原 4472C4（SXSSF 的样式委托内部 XSSF 创建）
            xs.setFillForegroundColor(new XSSFColor(new byte[]{(byte) 0x44, (byte) 0x72, (byte) 0xC4}, null));
        } else {
            style.setFillForegroundColor(IndexedColors.ROYAL_BLUE.getIndex());   //兜底近似色
        }
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        style.setAlignment(HorizontalAlignment.CENTER);
        style.setVerticalAlignment(VerticalAlignment.CENTER);
        style.setWrapText(true);
        setThinBorders(style);
        return style;
    }

    /** 数据行样式组：[0]文本左对齐 [1]价格右对齐 [2]库存等数值居中（微软雅黑 10 号 + 细边框） */
    private static CellStyle[] buildDataStyles(Workbook wb) {
        Font font = wb.createFont();
        font.setFontName("微软雅黑");
        font.setFontHeightInPoints((short) 10);

        CellStyle text = wb.createCellStyle();
        text.setFont(font);
        text.setAlignment(HorizontalAlignment.LEFT);
        text.setVerticalAlignment(VerticalAlignment.CENTER);
        text.setWrapText(true);
        setThinBorders(text);

        CellStyle num = wb.createCellStyle();
        num.setFont(font);
        num.setAlignment(HorizontalAlignment.RIGHT);
        num.setVerticalAlignment(VerticalAlignment.CENTER);
        setThinBorders(num);

        CellStyle center = wb.createCellStyle();
        center.setFont(font);
        center.setAlignment(HorizontalAlignment.CENTER);
        center.setVerticalAlignment(VerticalAlignment.CENTER);
        center.setWrapText(true);
        setThinBorders(center);

        return new CellStyle[]{text, num, center};
    }

    private static void setThinBorders(CellStyle style) {
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
    }

}
