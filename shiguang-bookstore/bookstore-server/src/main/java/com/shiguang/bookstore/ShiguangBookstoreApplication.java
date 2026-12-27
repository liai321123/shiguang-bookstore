package com.shiguang.bookstore;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * 时光书店后端服务启动类（TDD §4.2）。
 *
 * <p>根包 {@code com.shiguang.bookstore} 同时覆盖：
 * <ul>
 *   <li>本模块的 controller/service/mapper/config 等子包</li>
 *   <li>bookstore-pojo 的 {@code com.shiguang.bookstore.pojo}</li>
 *   <li>bookstore-common 的 {@code com.shiguang.bookstore.common}</li>
 * </ul>
 * 因此默认组件扫描即可覆盖三个模块，无需额外配置 scanBasePackages。
 */
@SpringBootApplication
@MapperScan("com.shiguang.bookstore.mapper")
public class ShiguangBookstoreApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShiguangBookstoreApplication.class, args);
    }
}
