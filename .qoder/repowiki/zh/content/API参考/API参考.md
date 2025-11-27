# API参考

<cite>
**本文引用的文件**
- [src/App.vue](file://src/App.vue)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue)
- [public/plugin.json](file://public/plugin.json)
- [public/preload/services.js](file://public/preload/services.js)
- [src/main.js](file://src/main.js)
- [package.json](file://package.json)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖分析](#依赖分析)
7. [性能考虑](#性能考虑)
8. [故障排查指南](#故障排查指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
本文件为 SnTool-EnglishPhonetic 在 uTools 平台上的 API 参考文档，覆盖：
- uTools 平台 API 的使用：onPluginEnter 事件的触发条件、action 参数结构（包含 type、payload、code 等字段），以及在 App.vue 中的监听实现。
- 持久化存储 API：db.put() 与 db.get() 在保存/加载 API 配置、历史记录与缓存数据中的具体用法，含文档 _id 设计规范（如 'english_phonetic_api_config'）与数据结构要求。
- 其他 uTools API：getPath() 的使用场景（由 preload/services.js 注入）。
- 内部函数接口：index.vue 中关键函数的签名与行为，包括 generate() 的执行流程与异常处理、saveApiConfig()/loadApiConfig() 的数据库操作细节、addToHistory()/removeFromHistory() 对数组状态的管理逻辑、copyPhonetic()/exportResult() 涉及的浏览器 API 调用方式。
- 函数间调用关系：watch 监听 word 变化后触发 generate()，生成成功后调用 addToHistory() 等。

## 项目结构
- 前端采用 Vue 3 单页应用，入口为 src/main.js，根组件为 src/App.vue。
- 功能模块位于 src/EnglishPhoneticHelper/index.vue，负责单词输入、AI 生成、结果展示、历史记录与缓存管理。
- uTools 插件元信息位于 public/plugin.json，preload/services.js 向渲染进程注入 Node.js 能力（如文件读写、getPath）。
- package.json 定义了依赖与脚本，其中包含 utools-api-types 以提供 uTools API 类型声明。

```mermaid
graph TB
A["src/main.js<br/>应用入口"] --> B["src/App.vue<br/>路由与插件事件监听"]
B --> C["src/EnglishPhoneticHelper/index.vue<br/>功能主组件"]
D["public/plugin.json<br/>插件元信息"] --> B
E["public/preload/services.js<br/>preload 注入服务"] --> F["window.services<br/>文件读写/路径获取"]
C --> G["window.utools.db<br/>持久化存储(db.put/db.get)"]
C --> H["window.utools.getPath<br/>下载目录等路径"]
C --> I["navigator.clipboard<br/>剪贴板API"]
C --> J["Blob/URL<br/>导出文本文件"]
```

图表来源
- [src/main.js](file://src/main.js#L1-L6)
- [src/App.vue](file://src/App.vue#L1-L25)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L1-L120)
- [public/plugin.json](file://public/plugin.json#L1-L20)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)

章节来源
- [src/main.js](file://src/main.js#L1-L6)
- [package.json](file://package.json#L1-L19)

## 核心组件
- App.vue：监听 onPluginEnter/onPluginOut，根据 action.code 决定渲染路径，并将 action 作为 enterAction 传入功能组件。
- EnglishPhoneticHelper/index.vue：实现输入校验、AI 生成、结果展示、历史记录与缓存管理、复制与导出、uTools 输入适配等。

章节来源
- [src/App.vue](file://src/App.vue#L1-L25)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L146-L200)

## 架构总览
下图展示了从 uTools 进入到功能组件的数据流与交互：

```mermaid
sequenceDiagram
participant U as "uTools"
participant P as "preload/services.js"
participant A as "App.vue"
participant H as "EnglishPhoneticHelper/index.vue"
U->>P : "进入插件时触发"
P-->>H : "window.translatorPayload(可选)"
U->>A : "onPluginEnter(action)"
A->>A : "解析 action.code/enterAction"
A-->>H : "渲染组件并传入 enterAction"
H->>H : "watch(word) 自动触发 generate()"
H->>H : "generate() 调用外部 API 并解析结果"
H->>H : "addToHistory()/saveHistory()"
H->>H : "copyPhonetic()/exportResult()"
H->>H : "db.put()/db.get() 持久化配置/历史/缓存"
```

图表来源
- [src/App.vue](file://src/App.vue#L8-L16)
- [public/plugin.json](file://public/plugin.json#L8-L18)
- [public/preload/services.js](file://public/preload/services.js#L27-L40)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L566-L658)

## 详细组件分析

### uTools 平台 API
- onPluginEnter 事件
  - 触发条件：用户通过 uTools 命令或快捷指令进入插件功能。
  - 参数结构（action）：
    - type：字符串，如 "over" 表示从搜索框拖拽/粘贴文本进入。
    - payload：字符串或对象，包含进入时的文本内容；当 type 为 "over" 时，payload 可能为字符串或包含 text 字段的对象。
    - code：字符串，用于标识功能路由，如 "phonetic"。
  - 在 App.vue 中的监听实现：
    - 使用 window.utools.onPluginEnter 回调设置 route 与 enterAction。
    - 当 code 为 "phonetic" 时，渲染 EnglishPhoneticHelper 组件并将 enterAction 作为 prop 传入。
  - 参考路径：
    - [onPluginEnter 监听与路由设置](file://src/App.vue#L8-L16)
    - [插件命令与 code 定义](file://public/plugin.json#L8-L18)

- getPath() 等其他 uTools API
  - preload/services.js 注入 window.services，其中包含 window.utools.getPath('downloads') 的使用示例，用于拼接下载目录路径。
  - 参考路径：
    - [preload 注入与 getPath 使用](file://public/preload/services.js#L1-L25)

章节来源
- [src/App.vue](file://src/App.vue#L8-L16)
- [public/plugin.json](file://public/plugin.json#L8-L18)
- [public/preload/services.js](file://public/preload/services.js#L1-L25)

### 持久化存储 API（db.put 与 db.get）
- 文档 _id 设计规范
  - API 配置：'english_phonetic_api_config'
  - 历史记录：'english_phonetic_history'
  - 缓存数据：'english_phonetic_cache'
- 数据结构要求
  - API 配置：包含 endpoint、apiKey、model、preset 等字段的对象。
  - 历史记录：数组，元素为包含 word、phonetic、meaning、phoneticMnemonic、pronunciation 等字段的对象。
  - 缓存数据：数组形式的 Map entries（键值对数组），用于序列化 Map。
- 使用示例（路径）
  - 保存 API 配置：[保存配置函数](file://src/EnglishPhoneticHelper/index.vue#L222-L240)
  - 读取 API 配置：[加载配置函数](file://src/EnglishPhoneticHelper/index.vue#L243-L259)
  - 保存历史记录：[保存历史函数](file://src/EnglishPhoneticHelper/index.vue#L516-L526)
  - 读取历史记录：[加载历史函数](file://src/EnglishPhoneticHelper/index.vue#L529-L539)
  - 保存缓存：[保存缓存函数](file://src/EnglishPhoneticHelper/index.vue#L541-L552)
  - 读取缓存：[加载缓存函数](file://src/EnglishPhoneticHelper/index.vue#L555-L564)

章节来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L222-L259)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L516-L564)

### 内部函数接口（index.vue）
- generate()
  - 执行流程
    - 校验输入长度与字符集，检查 API 是否已配置。
    - 若存在缓存则直接返回缓存结果。
    - 发起外部 API 请求，解析返回的 JSON 文本，提取所需字段并写入 result。
    - 将结果写入缓存并调用 addToHistory()。
  - 异常处理
    - 捕获网络请求失败、JSON 解析错误、未知异常，并设置 error 提示。
  - 参考路径：
    - [generate 主流程与异常处理](file://src/EnglishPhoneticHelper/index.vue#L305-L402)

- saveApiConfig()/loadApiConfig()
  - saveApiConfig()
    - 将当前 apiConfig 与 preset 组合为配置对象，调用 window.utools.db.put() 保存至 _id='english_phonetic_api_config'。
    - 成功后短暂提示“已保存”，异常时设置错误提示。
  - loadApiConfig()
    - 通过 window.utools.db.get('english_phonetic_api_config') 读取并恢复 apiConfig 与 selectedPreset。
  - 参考路径：
    - [保存配置](file://src/EnglishPhoneticHelper/index.vue#L222-L240)
    - [加载配置](file://src/EnglishPhoneticHelper/index.vue#L243-L259)

- addToHistory()/removeFromHistory()
  - addToHistory(item)
    - 去重后插入数组头部，若长度超过 20 则移除末尾元素，随后调用 saveHistory()。
  - removeFromHistory(index)
    - 直接按索引删除对应历史项，并调用 saveHistory()。
  - 参考路径：
    - [添加历史](file://src/EnglishPhoneticHelper/index.vue#L485-L494)
    - [删除历史](file://src/EnglishPhoneticHelper/index.vue#L510-L513)
    - [保存历史](file://src/EnglishPhoneticHelper/index.vue#L516-L526)

- copyPhonetic()/exportResult()
  - copyPhonetic(text)
    - 使用 navigator.clipboard.writeText() 复制文本，成功后切换 copied 状态并在 2 秒后复位；异常时设置错误提示。
  - exportResult()
    - 构造文本内容，使用 Blob 与 URL.createObjectURL 创建下载链接，触发下载并清理 URL；异常时设置错误提示。
  - 参考路径：
    - [复制谐音](file://src/EnglishPhoneticHelper/index.vue#L405-L415)
    - [复制完整结果](file://src/EnglishPhoneticHelper/index.vue#L418-L439)
    - [导出结果](file://src/EnglishPhoneticHelper/index.vue#L442-L475)

- 输入与自动翻译
  - validateInput()
    - 校验长度与字符集，非法字符会被过滤或截断，并设置 inputError。
  - watch(word)
    - 来自 uTools 的输入：立即翻译（带防抖延迟与 nextTick 确保值生效）。
    - 手动输入：1.5 秒防抖后翻译。
  - 参考路径：
    - [输入校验](file://src/EnglishPhoneticHelper/index.vue#L262-L283)
    - [自动翻译与防抖](file://src/EnglishPhoneticHelper/index.vue#L566-L604)

- uTools 输入适配
  - watch(props.enterAction)
    - 解析 action.type 与 payload，支持 "over" 与字符串两种 payload 形态。
    - 将文本填充到 word，随后触发 generate()（在 API 配置就绪且非空时）。
  - 参考路径：
    - [uTools 输入适配](file://src/EnglishPhoneticHelper/index.vue#L619-L658)

- 生命周期与资源清理
  - onMounted：加载 API 配置、历史记录与缓存。
  - onUnmounted：清理防抖定时器。
  - 参考路径：
    - [挂载与卸载](file://src/EnglishPhoneticHelper/index.vue#L606-L617)

章节来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L262-L402)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L405-L475)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L485-L564)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L566-L658)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L606-L617)

### 调用关系与数据流
- watch(word) → generate() → addToHistory() → saveHistory()
- generate() 使用 navigator.clipboard 与 Blob/URL 进行复制与导出
- db.put()/db.get() 在多个函数中被调用以持久化配置/历史/缓存

```mermaid
flowchart TD
Start(["输入变更"]) --> CheckEmpty{"是否为空?"}
CheckEmpty --> |是| Clear["清空结果/错误"]
CheckEmpty --> |否| Debounce["防抖/立即翻译"]
Debounce --> Gen["generate() 执行"]
Gen --> CacheCheck{"缓存命中?"}
CacheCheck --> |是| UseCache["使用缓存结果"]
CacheCheck --> |否| CallAPI["调用外部API"]
CallAPI --> Parse["解析JSON并组装结果"]
Parse --> SaveCache["保存缓存"]
SaveCache --> AddHist["添加历史并保存"]
AddHist --> Done(["完成"])
UseCache --> Done
Gen --> Error["捕获异常并设置错误提示"]
Error --> Done
```

图表来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L305-L402)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L485-L526)

## 依赖分析
- Vue 3：用于组件化与响应式数据（ref、computed、watch、onMounted、onUnmounted）。
- utools-api-types：提供 uTools 平台 API 的类型声明，便于开发时 IDE 提示与类型安全。
- 浏览器 API：navigator.clipboard、Blob、URL.createObjectURL、URL.revokeObjectURL。

```mermaid
graph LR
VUE["Vue 3"] --> COMP["EnglishPhoneticHelper/index.vue"]
TYPES["utools-api-types"] --> COMP
COMP --> DB["window.utools.db"]
COMP --> PATH["window.utools.getPath"]
COMP --> CLIP["navigator.clipboard"]
COMP --> BLOB["Blob/URL"]
```

图表来源
- [package.json](file://package.json#L1-L19)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L146-L200)

章节来源
- [package.json](file://package.json#L1-L19)

## 性能考虑
- 防抖优化：手动输入场景使用 1.5 秒防抖，减少不必要的 API 调用与 UI 更新。
- 缓存策略：使用 Map(word→结果) 缓存最近查询结果，命中后直接返回，显著降低重复请求成本。
- 历史记录上限：限制历史数量为 20，避免存储膨胀。
- 异步操作：复制与导出均使用异步 API，避免阻塞主线程。

## 故障排查指南
- API 配置未保存或加载失败
  - 现象：界面提示“请先配置 API”或加载配置报错。
  - 排查：确认 db.put()/db.get() 的 _id 正确；检查 apiConfig 对象结构；查看控制台错误日志。
  - 参考路径：
    - [保存配置](file://src/EnglishPhoneticHelper/index.vue#L222-L240)
    - [加载配置](file://src/EnglishPhoneticHelper/index.vue#L243-L259)

- 生成失败
  - 现象：出现“AI 生成失败”提示。
  - 排查：检查网络连接、endpoint 与 apiKey 是否正确、外部 API 返回是否为有效 JSON；查看 generate() 中的异常分支。
  - 参考路径：
    - [generate 异常处理](file://src/EnglishPhoneticHelper/index.vue#L305-L402)

- 复制失败
  - 现象：复制谐音或完整结果失败。
  - 排查：确认页面处于安全上下文（HTTPS 或 localhost 开发环境），检查 navigator.clipboard 权限与可用性。
  - 参考路径：
    - [复制谐音](file://src/EnglishPhoneticHelper/index.vue#L405-L415)
    - [复制完整结果](file://src/EnglishPhoneticHelper/index.vue#L418-L439)

- 导出失败
  - 现象：导出文本文件失败。
  - 排查：确认 Blob/URL API 可用，下载链接创建与点击流程无异常；检查异常分支提示。
  - 参考路径：
    - [导出结果](file://src/EnglishPhoneticHelper/index.vue#L442-L475)

- 历史记录/缓存无法持久化
  - 现象：刷新后历史或缓存丢失。
  - 排查：确认 db.put()/db.get() 的 _id 一致；检查数据结构是否符合预期（历史为数组、缓存为 Map entries 数组）。
  - 参考路径：
    - [保存历史](file://src/EnglishPhoneticHelper/index.vue#L516-L526)
    - [加载历史](file://src/EnglishPhoneticHelper/index.vue#L529-L539)
    - [保存缓存](file://src/EnglishPhoneticHelper/index.vue#L541-L552)
    - [加载缓存](file://src/EnglishPhoneticHelper/index.vue#L555-L564)

## 结论
本项目在 uTools 平台上实现了完整的英语单词谐音记忆辅助工具，通过 onPluginEnter 事件与 enterAction 参数实现多入口适配，结合 db.put()/db.get() 实现配置、历史与缓存的持久化，配合 generate() 的输入校验、缓存与异常处理，以及 copyPhonetic()/exportResult() 的浏览器 API 调用，形成了清晰、健壮的前端工作流。建议在生产环境中进一步完善错误上报与用户反馈，并对不同外部 API 的兼容性进行更细粒度的异常分支处理。

## 附录
- 典型调用场景（路径）
  - 从 uTools 拖拽文本进入：[uTools 输入适配](file://src/EnglishPhoneticHelper/index.vue#L619-L658)
  - 手动输入自动翻译：[自动翻译与防抖](file://src/EnglishPhoneticHelper/index.vue#L566-L604)
  - 保存/加载 API 配置：[保存配置](file://src/EnglishPhoneticHelper/index.vue#L222-L240)、[加载配置](file://src/EnglishPhoneticHelper/index.vue#L243-L259)
  - 保存/加载 历史与缓存：[保存历史](file://src/EnglishPhoneticHelper/index.vue#L516-L526)、[加载历史](file://src/EnglishPhoneticHelper/index.vue#L529-L539)、[保存缓存](file://src/EnglishPhoneticHelper/index.vue#L541-L552)、[加载缓存](file://src/EnglishPhoneticHelper/index.vue#L555-L564)
  - 复制与导出：[复制谐音](file://src/EnglishPhoneticHelper/index.vue#L405-L415)、[复制完整结果](file://src/EnglishPhoneticHelper/index.vue#L418-L439)、[导出结果](file://src/EnglishPhoneticHelper/index.vue#L442-L475)