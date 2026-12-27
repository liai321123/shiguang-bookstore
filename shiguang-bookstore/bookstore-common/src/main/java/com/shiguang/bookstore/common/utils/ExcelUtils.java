package com.shiguang.bookstore.common.utils;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;

import java.math.BigDecimal;

public class ExcelUtils {

    private static final DataFormatter FORMATTER = new DataFormatter();

    public static BigDecimal getBigDecimal(Row row, int col){
        if (row == null) return null;
        String s = getString(row, col);
        if (s == null || s.isEmpty()) return null;
        try {
            return new BigDecimal(s);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public static Integer getInt(Row row, int col) {
        if (row == null) return null;
        String s = getString(row, col);
        if (s == null || s.isEmpty()) return null;
        try {
            return Integer.parseInt(s);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public static Long getLong(Row row, int col) {
        if (row == null) return null;
        String s = getString(row, col);
        if (s == null || s.isEmpty()) return null;
        try {
            return Long.parseLong(s);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public static String getString(Row row, int col) {
        if (row == null) return null;
        Cell cell = row.getCell(col);
        if (cell == null) return null;
        return FORMATTER.formatCellValue(cell).trim();
    }
}