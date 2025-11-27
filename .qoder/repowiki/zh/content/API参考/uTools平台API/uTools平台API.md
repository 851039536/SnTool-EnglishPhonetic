# uTools平台API

<cite>
**本文引用的文件列表**
- [src/App.vue](file://src/App.vue)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue)
- [public/preload/services.js](file://public/preload/services.js)
- [public/plugin.json](file://public/plugin.json)
- [src/main.js](file://src/main.js)
- [jsconfig.json](file://jsconfig.json)
- [package.json](file://package.json)
- [vite.config.js](file://vite.config.js)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考虑](#性能考虑)
8. [故障排查指南](#故障排查指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
本文件面向SnTool-EnglishPhonetic项目在uTools平台上的API使用与集成，重点说明以下内容：
- onPluginEnter事件的触发机制与在App.vue中的监听实现（window.utools.onPluginEnter）
- 事件回调参数action的结构与用途（包含type、payload、code等字段），以及如何驱动应用路由与数据初始化
- 数据库API的使用：db.put()与db.get()在项目中的实际应用场景（以_id分别为'english_phonetic_api_config'、'english_phonetic_history'、'english_phonetic_cache'进行配置、历史与缓存的持久化）
- 其他uTools API扩展能力：如getPath()的使用场景
- 错误处理策略与性能优化建议（如避免频繁数据库操作）

## 项目结构
该项目采用Vue 3单页应用结构，配合uTools插件配置与预加载脚本，实现“进入插件即触发”的交互体验。关键文件职责如下：
- src/App.vue：根组件，负责监听onPluginEnter/onPluginOut事件，根据action.code切换路由，并将action对象作为enterAction传入子组件
- src/EnglishPhoneticHelper/index.vue：主功能组件，负责API配置、输入校验、AI生成、历史记录与缓存管理、导出与复制等
- public/preload/services.js：预加载脚本，向渲染进程注入Node能力与插件功能配置（含translator功能的enter回调）
- public/plugin.json：uTools插件配置，声明功能码、命令类型与主入口
- src/main.js：应用入口，挂载根组件
- jsconfig.json：引入utools-api-types类型定义，便于开发期提示
- package.json：依赖声明，包含utools-api-types
- vite.config.js：Vite构建配置

```mermaid
graph TB
subgraph "uTools插件"
P["plugin.json<br/>功能与命令配置"]
Pre["preload/services.js<br/>预加载脚本"]
end
subgraph "前端应用"
M["src/main.js<br/>应用入口"]
A["src/App.vue<br/>根组件"]
H["src/EnglishPhoneticHelper/index.vue<br/>主功能组件"]
end
P --> A
Pre --> A
M --> A
A --> H
```

图表来源
- [public/plugin.json](file://public/plugin.json#L1-L19)
- [public/preload/services.js](file://public/preload/services.js#L1-L39)
- [src/main.js](file://src/main.js#L1-L6)
- [src/App.vue](file://src/App.vue#L1-L24)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L1-L120)

章节来源
- [src/App.vue](file://src/App.vue#L1-L24)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L1-L120)
- [public/preload/services.js](file://public/preload/services.js#L1-L39)
- [public/plugin.json](file://public/plugin.json#L1-L19)
- [src/main.js](file://src/main.js#L1-L6)
- [jsconfig.json](file://jsconfig.json#L1-L12)
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)

## 核心组件
- onPluginEnter事件监听与路由控制：App.vue在mounted生命周期注册window.utools.onPluginEnter回调，将action.code赋值给route，用于条件渲染主功能组件；同时注册onPluginOut回调，在插件退出时重置route
- enterAction传递：App.vue将整个action对象作为enterAction属性传入EnglishPhoneticHelper组件，供子组件在props中接收并处理
- 数据持久化：EnglishPhoneticHelper组件通过window.utools.db.put()/db.get()分别实现API配置、历史记录与缓存的读写
- 输入处理：EnglishPhoneticHelper组件基于props.enterAction的payload，自动填充输入并触发生成逻辑（针对over类型与直接输入两种payload形态）

章节来源
- [src/App.vue](file://src/App.vue#L1-L24)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L194-L260)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L221-L240)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L242-L259)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L515-L564)

## 架构总览
下图展示了从uTools触发到前端组件响应、再到数据持久化的整体流程。

```mermaid
sequenceDiagram
participant U as "uTools"
participant P as "plugin.json"
participant Pre as "preload/services.js"
participant App as "App.vue"
participant Helper as "EnglishPhoneticHelper/index.vue"
participant DB as "uTools数据库"
U->>P : "启动插件并解析功能配置"
U->>Pre : "加载预加载脚本"
U->>App : "onPluginEnter(action)"
App->>App : "设置route=action.code<br/>enterAction=action"
App->>Helper : "渲染主功能组件并传入enterAction"
Helper->>DB : "db.get('english_phonetic_api_config')"
Helper->>DB : "db.get('english_phonetic_history')"
Helper->>DB : "db.get('english_phonetic_cache')"
Helper->>Helper : "watch(props.enterAction)<br/>解析payload并填充输入"
Helper->>Helper : "generate() 触发AI生成"
Helper->>DB : "db.put(... 配置/历史/缓存)"
```

图表来源
- [public/plugin.json](file://public/plugin.json#L1-L19)
- [public/preload/services.js](file://public/preload/services.js#L1-L39)
- [src/App.vue](file://src/App.vue#L1-L24)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L194-L260)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L221-L240)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L242-L259)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L515-L564)

## 详细组件分析

### onPluginEnter事件与路由控制
- 事件监听：App.vue在mounted中注册window.utools.onPluginEnter回调，将action.code赋值给route，用于控制是否渲染EnglishPhoneticHelper组件
- 事件退出：同时注册window.utools.onPluginOut回调，当插件被退出时重置route为空字符串
- enterAction传递：将action对象作为enterAction属性传入子组件，供后续处理payload与触发自动翻译

```mermaid
flowchart TD
Start(["onMounted"]) --> RegEnter["注册 onPluginEnter 回调"]
RegEnter --> OnEnter{"收到 action"}
OnEnter --> |存在| SetRoute["route = action.code"]
SetRoute --> SetAction["enterAction = action"]
SetAction --> Render["渲染 EnglishPhoneticHelper 并传入 enterAction"]
OnEnter --> |不存在| Wait["等待下次触发"]
Render --> End(["完成"])
Wait --> End
```

图表来源
- [src/App.vue](file://src/App.vue#L1-L24)

章节来源
- [src/App.vue](file://src/App.vue#L1-L24)

### enterAction参数结构与处理
- 参数结构：action对象包含type、payload、code等字段
- payload形态：
  - over类型：payload通常为对象，其中包含text字段
  - 直接输入：payload可为字符串或包含text的对象
- 处理逻辑：EnglishPhoneticHelper组件通过watch(props.enterAction)解析payload，将文本填充到输入框，并在必要时触发生成流程

```mermaid
flowchart TD
Enter(["接收 props.enterAction"]) --> HasPayload{"payload 是否存在？"}
HasPayload --> |否| Exit["忽略"]
HasPayload --> |是| TypeCheck{"action.type 是 over 吗？"}
TypeCheck --> |是| GetTextOver["从 payload.text 获取文本"]
TypeCheck --> |否| GetTextOther["从 payload 或 payload.text 获取文本"]
GetTextOver --> Fill["设置 isFromUtools=true 并填充 word"]
GetTextOther --> Fill
Fill --> Debounce["watch(word) 触发生成延迟/去抖"]
Debounce --> Exit
```

图表来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L619-L658)

章节来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L619-L658)

### 数据库API：db.put()与db.get()的实际应用
- 配置持久化：_id='english_phonetic_api_config'
  - 写入：保存endpoint、apiKey、model、preset等配置项
  - 读取：启动时加载配置，确保用户无需每次手动输入
- 历史记录持久化：_id='english_phonetic_history'
  - 写入：将历史数组保存为data
  - 读取：启动时加载历史，限制最大条数，保证体验与性能
- 缓存持久化：_id='english_phonetic_cache'
  - 写入：将Map序列化为键值对数组保存
  - 读取：启动时恢复Map，避免重复请求

```mermaid
flowchart TD
Init(["组件 mounted"]) --> LoadCfg["db.get('english_phonetic_api_config')"]
Init --> LoadHis["db.get('english_phonetic_history')"]
Init --> LoadCache["db.get('english_phonetic_cache')"]
SaveCfg["db.put({ _id:'english_phonetic_api_config', data })"] --> CfgOK["配置保存成功"]
SaveHis["db.put({ _id:'english_phonetic_history', data })"] --> HisOK["历史保存成功"]
SaveCache["db.put({ _id:'english_phonetic_cache', data })"] --> CacheOK["缓存保存成功"]
```

图表来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L221-L240)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L242-L259)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L515-L564)

章节来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L221-L240)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L242-L259)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L515-L564)

### 其他uTools API扩展能力：getPath()
- 作用：获取系统路径（如下载目录），用于文件写入等场景
- 使用场景：预加载脚本通过window.utools.getPath('downloads')拼接下载路径，实现文本/图片导出文件的落盘
- 注意事项：仅在预加载脚本中可用，渲染进程中通过window.utools.getPath调用

章节来源
- [public/preload/services.js](file://public/preload/services.js#L1-L39)

### 预加载脚本与插件功能配置
- 预加载脚本注入：向window注入services对象，提供文件读写能力
- 插件功能配置：window.exports中定义translator功能的enter回调，将搜索框文本传递给渲染进程（通过window.translatorPayload）

章节来源
- [public/preload/services.js](file://public/preload/services.js#L1-L39)
- [public/preload/services.js](file://public/preload/services.js#L26-L39)

## 依赖关系分析
- 类型定义：jsconfig.json引入utools-api-types，提供window.utools及相关API的类型提示
- 运行时API：EnglishPhoneticHelper组件直接使用window.utools.db.put()/db.get()进行数据持久化
- 预加载API：预加载脚本通过window.utools.getPath访问系统路径
- 插件配置：plugin.json声明功能码与命令类型，决定onPluginEnter触发时机与行为

```mermaid
graph LR
JSConf["jsconfig.json<br/>utools-api-types"] --> Helper["EnglishPhoneticHelper/index.vue"]
Plugin["plugin.json<br/>功能与命令"] --> App["App.vue"]
Preload["preload/services.js<br/>预加载脚本"] --> App
App --> Helper
Helper --> DB["uTools数据库"]
Preload --> Path["window.utools.getPath(...)"]
```

图表来源
- [jsconfig.json](file://jsconfig.json#L1-L12)
- [public/plugin.json](file://public/plugin.json#L1-L19)
- [public/preload/services.js](file://public/preload/services.js#L1-L39)
- [src/App.vue](file://src/App.vue#L1-L24)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L1-L120)

章节来源
- [jsconfig.json](file://jsconfig.json#L1-L12)
- [public/plugin.json](file://public/plugin.json#L1-L19)
- [public/preload/services.js](file://public/preload/services.js#L1-L39)
- [src/App.vue](file://src/App.vue#L1-L24)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L1-L120)

## 性能考虑
- 避免频繁数据库写入：组件在多个场景中写入数据库（保存配置、历史、缓存）。建议合并写入或批量写入，减少I/O次数
- 缓存优先策略：组件内部维护内存级Map缓存，优先命中再回源数据库，降低重复请求与写入频率
- 去抖与节流：输入自动翻译采用去抖策略，避免高频触发生成流程
- 历史记录上限：限制历史数量，避免数据膨胀导致读写开销增大

章节来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L148-L160)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L484-L494)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L566-L604)

## 故障排查指南
- onPluginEnter未触发
  - 检查plugin.json中features配置是否包含目标功能码与命令类型
  - 确认App.vue中onPluginEnter/onPluginOut注册是否在mounted中执行
- enterAction为空或payload缺失
  - 确认payload形态（字符串或包含text的对象），并在watch(props.enterAction)中兼容处理
- 数据库读写异常
  - 检查db.put()/db.get()的_id是否与约定一致（配置/历史/缓存）
  - 查看try/catch捕获的错误信息，定位具体失败环节
- 文件写入失败
  - 确认预加载脚本中window.utools.getPath('downloads')可用且有权限
  - 检查文件名与编码设置是否正确

章节来源
- [public/plugin.json](file://public/plugin.json#L1-L19)
- [src/App.vue](file://src/App.vue#L1-L24)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L221-L240)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L242-L259)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L515-L564)
- [public/preload/services.js](file://public/preload/services.js#L1-L39)

## 结论
本项目通过uTools提供的onPluginEnter事件与数据库API，实现了“进入插件即触发”的用户体验与数据持久化能力。App.vue负责事件监听与路由控制，EnglishPhoneticHelper组件负责业务逻辑与数据持久化。通过合理的缓存策略与写入合并，可在保证功能完整性的同时提升性能与稳定性。

## 附录
- 代码示例路径（不展示具体代码，仅提供定位）
  - onPluginEnter事件监听与路由控制：[src/App.vue](file://src/App.vue#L1-L24)
  - enterAction参数解析与自动翻译触发：[src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L619-L658)
  - API配置读写（db.put/db.get）：[src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L221-L240), [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L242-L259)
  - 历史记录读写（db.put/db.get）：[src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L515-L564)
  - 缓存读写（db.put/db.get）：[src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L515-L564)
  - 预加载脚本与getPath使用：[public/preload/services.js](file://public/preload/services.js#L1-L39)
  - 插件功能配置（plugin.json）：[public/plugin.json](file://public/plugin.json#L1-L19)
  - 开发期类型提示（jsconfig.json）：[jsconfig.json](file://jsconfig.json#L1-L12)
  - 应用入口（src/main.js）：[src/main.js](file://src/main.js#L1-L6)