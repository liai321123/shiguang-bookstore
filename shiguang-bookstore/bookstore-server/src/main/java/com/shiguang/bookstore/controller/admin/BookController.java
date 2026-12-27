package com.shiguang.bookstore.controller.admin;

import com.shiguang.bookstore.common.result.PageResult;
import com.shiguang.bookstore.pojo.dto.BookQueryDTO;
import com.shiguang.bookstore.pojo.dto.BookSavePayload;
import com.shiguang.bookstore.pojo.vo.BookDetailVO;
import com.shiguang.bookstore.pojo.vo.BookExportQueryVO;
import com.shiguang.bookstore.pojo.vo.BookImportResultVO;
import com.shiguang.bookstore.pojo.vo.BookVO;
import com.shiguang.bookstore.pojo.vo.Result;
import com.shiguang.bookstore.service.BookService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class BookController {
    @Autowired
    private BookService bookService;

    //----------------------------------Book_CRUD----------------------------------------

    /**
     * 分页查询图书（TDD §9.1 / §15.1）：返回 PageResult&lt;BookVO&gt;
     */
    @GetMapping("admin/books")
    public Result<PageResult<BookVO>> pageBook(BookQueryDTO query) {
        return Result.success(bookService.pageBook(query));
    }

    /**
     * 图书详情（TDD §9.1 / §15.1）：返回 BookDetailVO
     * 输入：一个id
     * 处理：使用 mapper 根据 id 查询，service 转成契约 VO（补 categoryName、tags 数组化）
     */
    @GetMapping("admin/books/{id}")
    public Result<BookDetailVO> getBook(@PathVariable long id) {
        return Result.success(bookService.getBook(id));
    }

    /**
     * 编辑图书（TDD §9.1 / §15.1）：请求体为 BookSavePayload，tags 为数组
     * id 由 RESTFUL 路径携带，body 不再承担实体定位职责
     */
    @PutMapping("admin/books/{id}")
    public Result<BookVO> updateBook(@PathVariable long id, @RequestBody BookSavePayload payload) {
        return Result.success(bookService.updateBook(id, payload));
    }

    /**
     * 新增图书（TDD §9.1 / §15.1）：请求体为 BookSavePayload，tags 为数组
     */
    @PostMapping("admin/books")
    public Result<BookVO> addBook(@RequestBody BookSavePayload payload) {
        return Result.success(bookService.addBook(payload));
    }

    @PatchMapping("admin/books/{id}/status")
    public Result<Void> updateStatus(@PathVariable long id, @RequestBody java.util.Map<String, String> body) {
        bookService.updateStatus(id, body == null ? null : body.get("status"));
        return Result.success(null);
    }

    @DeleteMapping("admin/books/{id}")
    public Result<Void> deleteBook(@PathVariable long id) {
        bookService.deleteBook(id);
        return Result.success(null);
    }

    /**
     * 封面图片上传（思路文档：/img/import → 落位 /api/admin/books/img/import）
     * 前端 FormData 携带图片字节流 + 条目 id；返回 /covers/{id}.{ext}，直接写进表单 cover 字段。
     * 按 id 而非 ISBN 命名：ISBN 可修改，改名会让旧文件成"图片孤儿"；id 是主键不可变，文件与条目天然一一对应。
     * 路径挂在 /api/** 下：JWT 拦截器只拦 /api/**，裸 /img/import 会成为无鉴权上传口。
     */
    @PostMapping("/admin/books/img/import")
    public Result uploadCover(@RequestParam("file") MultipartFile file,
                              @RequestParam("id") String id) {
        return bookService.uploadCover(file, id);
    }

    @PostMapping("/admin/files/image")
    public Result<java.util.Map<String, String>> uploadImage(@RequestParam("file") MultipartFile file,
                                                              @RequestParam(value = "id", required = false) String id) {
        Result<String> result = bookService.uploadCover(file, id);
        if (result.getCode() != 0) return Result.fail(result.getCode(), result.getMessage());
        return Result.success(java.util.Map.of("url", result.getData()));
    }

    //---------------------------------额外功能---------------------------------------

    /**
     * Excel图书导入
     * @param file
     * @return  返回响应体 BookExportQueryVO
     */
    @PostMapping("/admin/books/import")
    public Result importBooks(
            @RequestParam("file") MultipartFile file){
        if(file.isEmpty()){
            return Result.fail("未收到任何文件！(接收Excel文件接口)");
        }

        //TODO 薄处理
        return bookService.importData(file);
    }

    /**
     * 图书导出（TDD §9.1 第 9 项）
     * <p>
     * GET /api/admin/books/export?keyword=&categoryId=&status=&lowStock=
     * 响应为 .xlsx 文件流，无 Result 包装壳，前端走 blob 触发下载。
     */
    @GetMapping("/admin/books/export")
    public void exportBooks(BookExportQueryVO query, HttpServletResponse response) {//TODO 将响应体本身拿来out.flush()，现需要自己写流，因为传文件
        bookService.exportData(query, response);
    }

    /**
     * 空白模版下载
     * @param response
     */
    @GetMapping("/admin/books/template")
    public void downloadTemplate(HttpServletResponse response){
        bookService.exportTemplate(response);
    }



}
