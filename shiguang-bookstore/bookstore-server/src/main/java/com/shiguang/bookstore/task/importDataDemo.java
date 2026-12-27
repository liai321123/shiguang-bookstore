package com.shiguang.bookstore.task;


import com.shiguang.bookstore.mapper.BookMapper;
import com.shiguang.bookstore.pojo.entity.Book;
import com.shiguang.bookstore.pojo.vo.BookExportQueryVO;
import com.shiguang.bookstore.pojo.vo.BookImportErrorVO;
import com.shiguang.bookstore.pojo.vo.BookImportResultVO;
import com.shiguang.bookstore.pojo.vo.Result;
import com.shiguang.bookstore.service.BookService;
import jakarta.servlet.http.HttpServletResponse;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.util.*;

//@Service TODO 避免Autowire装配时发现两个实现
public class importDataDemo  {

    @Autowired
    private BookMapper bookMapper;

    // ==================== Excel 列索引（与模板顺序一致） ====================
    // ISBN | 书名 | 作者 | 出版社 | 出版年份 | 分类ID | 标签 | 售价 | 借阅库存 | 销售库存 | 封面 | 简介
    private static final int COL_ISBN = 0;
    private static final int COL_TITLE = 1;
    private static final int COL_AUTHOR = 2;
    private static final int COL_PUBLISHER = 3;
    private static final int COL_PUBLISH_YEAR = 4;
    private static final int COL_CATEGORY_ID = 5;
    private static final int COL_TAGS = 6;
    private static final int COL_PRICE = 7;
    private static final int COL_STOCK_BORROW = 8;
    private static final int COL_STOCK_SALE = 9;
    private static final int COL_COVER = 10;
    private static final int COL_DESCRIPTION = 11;

    //@Override
    public Result<BookImportResultVO> importData(MultipartFile file) {
        BookImportResultVO resultVO = new BookImportResultVO();
        List<BookImportErrorVO> errors = new ArrayList<>();
        int successCount = 0;
        int total = 0;

        // 同一 Excel 内 ISBN 去重，防止数据库唯一索引冲突
        Set<String> seenIsbns = new HashSet<>();

        try (InputStream is = file.getInputStream();
             Workbook workbook = new XSSFWorkbook(is)) {

            Sheet sheet = workbook.getSheetAt(0); // 取第一个 sheet
            int lastRow = sheet.getLastRowNum();

            for (int i = 1; i <= lastRow; i++) { // 从 1 开始，跳过表头
                Row row = sheet.getRow(i);
                if (row == null) continue;

                total++;
                int excelRow = i + 1; // Excel 行号：1 是表头，数据从 2 开始

                try {
                    // ① 读取必填字段
                    String isbn = getString(row, COL_ISBN);
                    String title = getString(row, COL_TITLE);

                    // ② 校验必填
                    if (isbn.isEmpty()) {
                        throw new IllegalArgumentException("ISBN 为空（必填）");
                    }
                    if (title.isEmpty()) {
                        throw new IllegalArgumentException("书名为空（必填）");
                    }

                    // ③ 校验 ISBN 格式（10 或 13 位数字）
                    if (!isbn.matches("\\d{10}|\\d{13}")) {
                        throw new IllegalArgumentException("ISBN 格式错误（应为 10 或 13 位数字）");
                    }

                    // ④ 同一 Excel 内 ISBN 重复检查
                    if (!seenIsbns.add(isbn)) {
                        throw new IllegalArgumentException("ISBN 在本次导入中重复");
                    }

                    // ⑤ 校验分类是否存在且启用
                    Long categoryId = getLong(row, COL_CATEGORY_ID);
                    if (categoryId == null) {
                        throw new IllegalArgumentException("分类 ID 为空（必填）");
                    }
                    if (bookMapper.countValidCategory(categoryId) == 0) {
                        throw new IllegalArgumentException("分类 ID 不存在或未启用: " + categoryId);
                    }

                    // ⑥ 校验价格非负
                    Double price = getDouble(row, COL_PRICE);
                    if (price == null || price < 0) {
                        throw new IllegalArgumentException("价格为空或为负");
                    }

                    // ⑦ 校验库存非负
                    int stockBorrow = getInt(row, COL_STOCK_BORROW, 0);
                    int stockSale = getInt(row, COL_STOCK_SALE, 0);
                    if (stockBorrow < 0 || stockSale < 0) {
                        throw new IllegalArgumentException("库存不能为负");
                    }

                    // ⑧ 组装 Book 实体
                    Book book = new Book();
                    book.setIsbn(isbn);
                    book.setTitle(title);
                    book.setAuthor(getString(row, COL_AUTHOR));
                    book.setPublisher(getString(row, COL_PUBLISHER));
                    book.setPublishYear(getInt(row, COL_PUBLISH_YEAR, 0));
                    book.setCategoryId(categoryId);
                    book.setTags(getString(row, COL_TAGS));
                    book.setPrice(BigDecimal.valueOf(price));
                    book.setStockBorrow(stockBorrow);
                    book.setStockSale(stockSale);
                    book.setCover(getString(row, COL_COVER));
                    book.setDescription(getString(row, COL_DESCRIPTION));
                    book.setStatus("ON_SHELF");

                    // ⑨ 按 ISBN upsert（已存在则库存累加，不存在则新增）
                    bookMapper.upsertByIsbn(book);
                    successCount++;

                } catch (Exception e) {
                    // 收集失败明细，不中断后续行（部分成功模式）
                    errors.add(new BookImportErrorVO(
                            excelRow,
                            getString(row, COL_ISBN),
                            getString(row, COL_TITLE),
                            e.getMessage()
                    ));
                }
            }

        } catch (IOException e) {
            return Result.fail("Excel 解析失败: " + e.getMessage());
        }

        resultVO.setTotal(total);
        resultVO.setSuccessCount(successCount);
        resultVO.setFailCount(errors.size());
        resultVO.setErrors(errors);
        return Result.success(resultVO);
    }

    /** 导出功能在本 demo 类中不实现，由 {@link BookServiceImpl} 提供 */
    //@Override
    public void exportData(BookExportQueryVO query, HttpServletResponse response) {
        throw new UnsupportedOperationException("请使用 BookServiceImpl 的 exportData");
    }

    // ==================== 私有辅助方法 ====================

    /** 安全读取字符串单元格 */
    private String getString(Row row, int col) {
        Cell cell = row.getCell(col);
        if (cell == null) return "";
        cell.setCellType(CellType.STRING);
        return cell.getStringCellValue().trim();
    }

    /** 安全读取整数 */
    private int getInt(Row row, int col, int def) {
        Cell cell = row.getCell(col);
        if (cell == null) return def;
        try {
            if (cell.getCellType() == CellType.NUMERIC) {
                return (int) cell.getNumericCellValue();
            }
            return Integer.parseInt(cell.getStringCellValue().trim());
        } catch (Exception e) {
            return def;
        }
    }

    /** 安全读取 Long */
    private Long getLong(Row row, int col) {
        Cell cell = row.getCell(col);
        if (cell == null) return null;
        try {
            if (cell.getCellType() == CellType.NUMERIC) {
                return (long) cell.getNumericCellValue();
            }
            return Long.parseLong(cell.getStringCellValue().trim());
        } catch (Exception e) {
            return null;
        }
    }

    /** 安全读取 Double */
    private Double getDouble(Row row, int col) {
        Cell cell = row.getCell(col);
        if (cell == null) return null;
        try {
            if (cell.getCellType() == CellType.NUMERIC) {
                return cell.getNumericCellValue();
            }
            return Double.parseDouble(cell.getStringCellValue().trim());
        } catch (Exception e) {
            return null;
        }
    }
}
