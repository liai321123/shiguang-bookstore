import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

// 时光书店管理后台 Vite 配置
export default defineConfig({
  plugins: [
    vue(),
    // 自动导入 Vue / Vue Router / Pinia 的常用 API（仍可手动 import，二者共存）
    AutoImport({
      imports: ['vue', 'vue-router', 'pinia'],
      resolvers: [ElementPlusResolver()],
      dts: false
    }),
    // 按需自动注册 Element Plus 组件
    Components({
      resolvers: [ElementPlusResolver()],
      dts: false
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      },
      // 后端上传的封面静态资源也转发到 8080，dev 下图片才能正常显示
      '/covers': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  },
  css: {
    preprocessorOptions: {
      scss: {
        // 为每个 scss 文件自动注入主题变量
        // variables.scss 自身跳过注入，避免 @use 自循环
        additionalData: (content: string, filename: string) =>
          filename.endsWith('variables.scss')
            ? content
            : '@use "@/styles/variables.scss" as *;\n' + content
      }
    }
  }
})
