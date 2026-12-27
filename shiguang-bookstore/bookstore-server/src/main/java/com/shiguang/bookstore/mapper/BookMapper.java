package com.shiguang.bookstore.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.shiguang.bookstore.pojo.entity.Book;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface BookMapper extends BaseMapper<Book> {

    /**
     * 按 ISBN upsert：不存在则新增，存在则更新信息并累加库存（TDD §9.1 导入策略）。
     * XML 实现在 mapper/BookMapper.xml
     */
    int upsertByIsbn(Book book);

    /** 校验分类是否存在且启用，返回 1 存在 / 0 不存在 */
    @Select("SELECT COUNT(*) FROM category WHERE id = #{categoryId} AND status = 1 AND is_deleted = 0")
    int countValidCategory(Long categoryId);

    /** 根据ISBN查询row，用于判断ISBN是否重复 **/
    @Select("SELECT * FROM book WHERE isbn = #{isbn}")
    Book selectByIsbn(String isbn);

    @org.apache.ibatis.annotations.Select("SELECT COUNT(*) FROM borrow_record WHERE book_id = #{bookId} AND status = 'BORROWING'")
    long countActiveBorrows(Long bookId);

    @org.apache.ibatis.annotations.Select("SELECT COUNT(*) FROM order_item oi JOIN order_info o ON o.id = oi.order_id WHERE oi.book_id = #{bookId} AND o.status IN ('PENDING_PAY','PAID','SHIPPED')")
    long countOpenOrderItems(Long bookId);
}
