<template>
  <div>
    <el-card>
      <template #header>
        <span>分类管理</span>
        <el-button type="primary" size="small" style="float: right" @click="openCreate(ROOT_ID)">
          新增一级分类
        </el-button>
      </template>

      <div class="tree-tip">拖拽节点可移动到其他分类之下（后端会做防成环校验）；悬停节点显示操作按钮</div>

      <div v-loading="loading">
        <el-tree
          v-if="tree.length > 0"
          :data="tree"
          node-key="id"
          draggable
          default-expand-all
          :expand-on-click-node="false"
          :allow-drag="allowDrag"
          :allow-drop="allowDrop"
          @node-drop="onNodeDrop"
        >
          <template #default="{ data }">
            <div class="tree-node">
              <span class="node-name">{{ data.name }}</span>
              <span class="node-actions">
                <el-button link type="primary" size="small" @click.stop="openCreate(data.id)">新增子分类</el-button>
                <el-button v-if="data.id !== ROOT_ID" link type="primary" size="small" @click.stop="openRename(data)">
                  重命名
                </el-button>
                <el-button v-if="data.id !== ROOT_ID" link type="danger" size="small" @click.stop="onDelete(data)">
                  删除
                </el-button>
              </span>
            </div>
          </template>
        </el-tree>
        <el-empty v-else-if="!loading" description="暂无分类，点击右上角新增" />
      </div>
    </el-card>

    <!-- 新增 / 重命名弹窗 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.mode === 'create' ? '新增分类' : '重命名分类'"
      width="420px"
      @closed="formRef?.resetFields()"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item v-if="dialog.mode === 'create'" label="父分类">
          <el-input :model-value="parentName" disabled />
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" maxlength="50" show-word-limit placeholder="请输入分类名称" @keyup.enter="onSubmit" />
        </el-form-item>
        <el-form-item v-if="dialog.mode === 'create'" label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="dialog.saving" @click="onSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { categoryApi } from '@/api/request/category'
import type { CategoryVO } from '@/types'

const ROOT_ID = '0' // parent_id=0 表示一级分类（虚拟根）

const loading = ref(false)
const tree = ref<CategoryVO[]>([])

/** el-tree 内部节点的最小结构（避免依赖组件库内部类型导出路径） */
interface TreeNodeLike {
  data: CategoryVO
  parent: TreeNodeLike | null
  childNodes: TreeNodeLike[]
}
type DropType = 'prev' | 'inner' | 'next'

// ---------- 树加载 ----------

async function loadTree(): Promise<void> {
  loading.value = true
  try {
    tree.value = normalizeTree(await categoryApi.tree())
  } catch {
    // 错误由拦截器提示
  } finally {
    loading.value = false
  }
}

/**
 * 分类树契约：CategoryVO[]（children 递归嵌套，parentId=0 为一级分类，见 TDD §9.1）。
 * 仅做 children 归一；id/parentId 已由后端按 TDD §6.5 序列化为字符串，无需再做类型转换。
 */
function normalizeTree(nodes: CategoryVO[]): CategoryVO[] {
  return nodes.map((node) => ({
    id: node.id,
    name: node.name,
    parentId: node.parentId ?? ROOT_ID,
    sort: Number(node.sort ?? 0),
    children: normalizeTree(node.children ?? [])
  }))
}

// ---------- 拖拽移动 ----------

/** 判断 id 是否位于 node 的子树内（防成环） */
function isDescendant(node: CategoryVO, id: string): boolean {
  return node.children.some((child) => child.id === id || isDescendant(child, id))
}

function allowDrag(node: TreeNodeLike): boolean {
  return node.data.id !== ROOT_ID // 虚拟根不可拖动
}

function allowDrop(draggingNode: TreeNodeLike, dropNode: TreeNodeLike, type: DropType): boolean {
  const drag = draggingNode.data
  const target = dropNode.data
  if (type === 'inner') {
    // 挂到 target 之下：target 不能是自己或位于自己子树内
    return target.id !== drag.id && !isDescendant(drag, target.id)
  }
  // prev/next：成为 target 的兄弟，target 不能位于自己子树内（否则父节点会落到自己子树里）
  return !isDescendant(drag, target.id)
}

async function onNodeDrop(draggingNode: TreeNodeLike): Promise<void> {
  const drag = draggingNode.data
  const parent = draggingNode.parent
  // 拖拽成功时 el-tree 已就地修改数据：新父节点取 draggingNode.parent（顶层时其 data 无 id，记 0）
  const targetParentId = parent?.data?.id ?? ROOT_ID
  const sort = Math.max(0, (parent?.childNodes ?? []).indexOf(draggingNode))
  // 拖回原位：不发起请求
  if (targetParentId === drag.parentId && sort === drag.sort) return
  try {
    // body 携带 id + parentId：后端 moveCategory(@RequestBody Category) 从 body 绑定实体
    await categoryApi.move(drag.id, { id: drag.id, parentId: targetParentId, sort })
    ElMessage.success('已移动')
  } catch {
    // 移动失败（如后端判定成环 2102）：重新拉取服务端数据还原本地树
    void loadTree()
  }
}

// ---------- 新增 / 重命名 ----------

const dialog = reactive<{
  visible: boolean
  mode: 'create' | 'rename'
  saving: boolean
  parentId: string
  targetId: string
}>({ visible: false, mode: 'create', saving: false, parentId: ROOT_ID, targetId: '' })

const formRef = ref<FormInstance>()
const form = reactive({ name: '', sort: 0 })
const rules: FormRules = {
  name: [{ required: true, whitespace: true, message: '请输入分类名称', trigger: 'blur' }]
}
const parentName = ref('')

function findNode(nodes: CategoryVO[], id: string): CategoryVO | undefined {
  for (const node of nodes) {
    if (node.id === id) return node
    const hit = findNode(node.children, id)
    if (hit) return hit
  }
  return undefined
}

function openCreate(parentId: string): void {
  dialog.mode = 'create'
  dialog.parentId = parentId
  parentName.value = parentId === ROOT_ID ? '一级分类（根目录）' : (findNode(tree.value, parentId)?.name ?? '')
  form.name = ''
  form.sort = 0
  dialog.visible = true
}

function openRename(node: CategoryVO): void {
  dialog.mode = 'rename'
  dialog.targetId = node.id
  form.name = node.name
  dialog.visible = true
}

async function onSubmit(): Promise<void> {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  dialog.saving = true
  try {
    if (dialog.mode === 'create') {
      await categoryApi.create({ parentId: dialog.parentId, name: form.name, sort: form.sort })
      ElMessage.success('新增成功')
    } else {
      // body 同时携带 id：后端 updateCategory(@RequestBody Category) 从 body 绑定实体，id 缺失将无法定位行
      await categoryApi.update(dialog.targetId, { id: dialog.targetId, name: form.name })
      ElMessage.success('重命名成功')
    }
    dialog.visible = false
    void loadTree()
  } catch {
    // 错误由拦截器提示
  } finally {
    dialog.saving = false
  }
}

// ---------- 删除 ----------

async function onDelete(node: CategoryVO): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确定删除分类「${node.name}」吗？若其下存在子分类或已挂载图书，删除将被后端拒绝。`,
      '删除确认',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return // 用户取消
  }
  try {
    await categoryApi.remove(node.id)
    ElMessage.success('删除成功')
    void loadTree()
  } catch {
    // 业务拒绝（2103：有子分类/有图书）由拦截器提示
  }
}

onMounted(() => void loadTree())
</script>

<style scoped>
.tree-tip {
  margin-bottom: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.tree-node {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  padding-right: 8px;
}

.tree-node .node-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 操作按钮默认隐藏，悬停节点时浮现，避免树被按钮挤乱 */
.tree-node .node-actions {
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 0.2s;
}

.tree-node:hover .node-actions {
  opacity: 1;
}
</style>
