/**
 * AI 集成层：LlmClient（普通/流式）、BookRetriever 召回、HallucinationValidator 校验、
 * BookSourceClient 外部书目源；Controller 不允许直接拼 Prompt（TDD §4.2）。
 */
package com.shiguang.bookstore.ai;
