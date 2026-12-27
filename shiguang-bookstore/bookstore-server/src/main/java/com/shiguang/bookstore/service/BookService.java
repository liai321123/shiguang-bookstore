package com.shiguang.bookstore.service;

import com.shiguang.bookstore.common.result.PageResult;
import com.shiguang.bookstore.pojo.dto.BookQueryDTO;
import com.shiguang.bookstore.pojo.dto.BookSavePayload;
import com.shiguang.bookstore.pojo.vo.BookDetailVO;
import com.shiguang.bookstore.pojo.vo.BookExportQueryVO;
import com.shiguang.bookstore.pojo.vo.BookImportResultVO;
import com.shiguang.bookstore.pojo.vo.BookVO;
import com.shiguang.bookstore.pojo.vo.Result;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.multipart.MultipartFile;

public interface BookService {

    Result<BookImportResultVO> importData(MultipartFile file);

    /**
     * 按筛选条件导出图书 Excel（TDD §9.1 第 9 项）
     * <p>
     * 响应直接写 HttpServletResponse 的输出流，无 Result 包装壳；
     * Content-Type 为 .xlsx 文件流，前端触发浏览器下载。
     */
    void exportData(BookExportQueryVO query, HttpServletResponse response);

    void exportTemplate(HttpServletResponse response);

    /** 图书分页（TDD §9.1 / §15.1）：返回 PageResult<BookVO> */
    PageResult<BookVO> pageBook(BookQueryDTO query);

    /** 图书详情（TDD §9.1 / §15.1）：返回 BookDetailVO */
    BookDetailVO getBook(long id);

    /** 编辑图书（TDD §15.2）：返回更新后的 BookVO */
    BookVO updateBook(long id, BookSavePayload payload);

    /** 新增图书（TDD §15.2）：返回新增后的 BookVO */
    BookVO addBook(BookSavePayload payload);

    void updateStatus(long id, String status);

    void deleteBook(long id);

    /**
     * 上传图书封面：multipart 字节流落盘到 app.cover-dir，按 {id}.{ext} 命名，
     * 返回可直接访问的静态路径 /covers/{id}.{ext}（由 WebMvcConfig 资源映射对外提供）。
     * 用主键 id 而非 ISBN 命名：ISBN 可修改，改名会让旧文件成"图片孤儿"（存储冗余）；
     * id 不可变，同一本书反复改 ISBN/换封面对应的都是同一个文件，幂等覆盖、不重复存储。
     */
    Result<String> uploadCover(MultipartFile file, String id);
}
