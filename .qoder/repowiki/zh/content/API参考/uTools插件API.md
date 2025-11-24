# uTools插件API

<cite>
**本文引用的文件**
- [src/App.vue](file://src/App.vue)
- [public/preload/services.js](file://public/preload/services.js)
- [public/plugin.json](file://public/plugin.json)
- [src/main.js](file://src/main.js)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue)
- [package.json](file://package.json)
- [jsconfig.json](file://jsconfig.json)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考量](#性能考量)
8. [故障排查指南](#故障排查指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
本文件面向uTools插件开发者，系统梳理本项目中window.utools对象的实际应用与API使用模式，重点覆盖：
- onPluginEnter/onPluginOut事件的注册与触发机制
- App.vue中通过action.code进行路由分发的实现
- getPath方法在文件操作中的用途（下载目录）
- db存储、shell执行、界面控制等常用API的使用范式
- 事件监听的错误处理与插件生命周期管理最佳实践
- 安全沙箱机制下的权限控制策略

## 项目结构
项目采用uTools插件标准结构，包含主页面、预加载脚本、功能清单与多个功能模块组件：
- public/plugin.json：插件入口、预加载脚本、功能清单
- public/preload/services.js：向渲染进程注入Node能力（文件读写）
- src/App.vue：插件主路由与生命周期事件绑定
- src/*.vue：各功能模块组件（变量翻译、代码片段、英语谐音、密码令牌）

```mermaid
graph TB
A["public/plugin.json<br/>插件配置"] --> B["public/preload/services.js<br/>预加载脚本"]
A --> C["src/App.vue<br/>主路由与生命周期"]
C --> D["src/VariableTranslator/index.vue<br/>变量翻译"]
C --> E["src/CodeSnippet/index.vue<br/>代码片段"]
C --> F["src/EnglishPhoneticHelper/index.vue<br/>英语谐音"]
C --> G["src/CryptographicToken/index.vue<br/>密码令牌未在主路由中直接展示"]
H["src/main.js<br/>应用挂载"] --> C
```

图表来源
- [public/plugin.json](file://public/plugin.json#L1-L50)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/App.vue](file://src/App.vue#L1-L39)
- [src/main.js](file://src/main.js#L1-L6)

章节来源
- [public/plugin.json](file://public/plugin.json#L1-L50)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/App.vue](file://src/App.vue#L1-L39)
- [src/main.js](file://src/main.js#L1-L6)

## 核心组件
- window.utools.onPluginEnter/onPluginOut：插件进入/退出事件监听，用于建立主路由与生命周期管理
- window.utools.getPath：获取系统路径（如下载目录），用于文件写入
- window.utools.db：本地数据库存取（读取/写入/批量读取）
- window.utools.showNotification/copyText/hideMainWindowPasteText：界面通知与剪贴板/粘贴控制
- window.services（预加载注入）：Node能力暴露（文件读写）

章节来源
- [src/App.vue](file://src/App.vue#L1-L39)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L214-L273)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L214-L256)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L211-L262)

## 架构总览
下图展示了uTools插件的运行时架构：插件配置声明功能清单，预加载脚本注入Node能力，主页面通过window.utools事件建立路由，各功能组件通过db与界面API完成业务逻辑。

```mermaid
graph TB
subgraph "uTools运行时"
P["plugin.json<br/>功能清单/入口"] --> L["preload/services.js<br/>注入Node能力"]
P --> M["App.vue<br/>onPluginEnter/Out<br/>路由分发"]
M --> T["VariableTranslator/index.vue<br/>db读写/界面控制"]
M --> S["CodeSnippet/index.vue<br/>db读写/界面控制"]
M --> H["EnglishPhoneticHelper/index.vue<br/>db读写/界面控制"]
end
L --> FS["Node fs/path<br/>文件读写"]
M --> U["window.utools<br/>事件/路径/通知/剪贴板"]
T --> U
S --> U
H --> U
```

图表来源
- [public/plugin.json](file://public/plugin.json#L1-L50)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/App.vue](file://src/App.vue#L1-L39)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L214-L273)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L214-L256)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L211-L262)

## 详细组件分析

### 事件生命周期与路由分发（App.vue）
- onPluginEnter回调接收action参数，其中action.code用于区分不同功能模块
- onPluginOut回调用于清理路由状态
- 通过ref(route)与模板条件渲染，将enterAction透传给对应子组件

```mermaid
sequenceDiagram
participant U as "uTools引擎"
participant A as "App.vue"
participant R as "路由(ref)"
participant C1 as "VariableTranslator"
participant C2 as "CodeSnippet"
participant C3 as "EnglishPhoneticHelper"
U->>A : onPluginEnter(action)
A->>R : 设置 route = action.code
A->>A : 保存 enterAction
A-->>C1 : 传递 enterAction
A-->>C2 : 传递 enterAction
A-->>C3 : 传递 enterAction
U->>A : onPluginOut(isKill)
A->>R : 清空 route
```

图表来源
- [src/App.vue](file://src/App.vue#L1-L39)

章节来源
- [src/App.vue](file://src/App.vue#L1-L39)

### 变量翻译组件（db存储与界面控制）
- db读写：使用window.utools.db.get/put存储API配置与历史记录
- 界面控制：使用window.utools.showNotification、window.utools.copyText等
- 生命周期：onMounted加载配置，watch监听enterAction变化以处理uTools输入

```mermaid
flowchart TD
Start(["进入组件"]) --> LoadCfg["加载API配置<br/>db.get('translator_api_config')"]
LoadCfg --> WaitInput["等待输入/按键事件"]
WaitInput --> FromUtools{"来自uTools输入?"}
FromUtools -- 是 --> FillInput["填充输入并立即翻译"]
FromUtools -- 否 --> Debounce["1.5秒防抖后翻译"]
FillInput --> Translate["请求LLM并解析结果"]
Debounce --> Translate
Translate --> SaveHistory["保存历史记录到db"]
SaveHistory --> Notify["showNotification提示"]
Notify --> End(["完成"])
```

图表来源
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L214-L273)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L401-L457)

章节来源
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L214-L273)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L401-L457)

### 代码片段组件（db存储与界面控制）
- db读写：使用window.utools.db.allDocs/put/remove实现数据持久化
- 界面控制：使用window.utools.showNotification、window.utools.copyText、window.utools.hideMainWindowPasteText
- 生命周期：onMounted加载数据，watch监听enterAction以预填代码

```mermaid
sequenceDiagram
participant S as "CodeSnippet/index.vue"
participant DB as "window.utools.db"
participant UI as "界面API"
S->>DB : allDocs(prefix)
DB-->>S : 文档列表
S->>S : 解密并渲染
S->>UI : showNotification("已加载")
S->>UI : copyText()/hideMainWindowPasteText()
S->>DB : put/remove(保存/删除)
DB-->>S : ok/error
S->>UI : showNotification(结果)
```

图表来源
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L214-L256)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L320-L351)

章节来源
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L214-L256)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L320-L351)

### 英语谐音组件（db存储与界面控制）
- db读写：使用window.utools.db.get/put存储API配置与历史记录
- 界面控制：使用window.utools.showNotification、window.utools.copyText
- 生命周期：onMounted加载配置与历史，watch监听enterAction变化以处理uTools输入

```mermaid
flowchart TD
Enter(["进入组件"]) --> LoadCfg["加载API配置<br/>db.get('english_phonetic_api_config')"]
Enter --> LoadHist["加载历史记录<br/>db.get('english_phonetic_history')"]
LoadCfg --> WatchInput["watch输入变化"]
LoadHist --> WatchInput
WatchInput --> AutoGen["自动/手动生成结果"]
AutoGen --> SaveHist["保存历史记录到db"]
SaveHist --> Notify["showNotification提示"]
Notify --> Done(["完成"])
```

图表来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L211-L262)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L437-L493)

章节来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L211-L262)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L437-L493)

### 预加载脚本与文件操作（getPath）
- 预加载脚本通过window.services向渲染进程暴露Node能力
- 使用window.utools.getPath('downloads')拼接下载目录路径
- 提供writeTextFile/writeImageFile等方法，将文本/图片写入下载目录

```mermaid
flowchart TD
Start(["调用预加载服务"]) --> GetPath["window.utools.getPath('downloads')"]
GetPath --> Join["path.join(目录, 文件名)"]
Join --> WriteTxt["writeTextFile/WriteImageFile"]
WriteTxt --> Return(["返回文件路径"])
```

图表来源
- [public/preload/services.js](file://public/preload/services.js#L1-L40)

章节来源
- [public/preload/services.js](file://public/preload/services.js#L1-L40)

## 依赖关系分析
- 插件入口与功能清单：public/plugin.json声明main、preload与features
- 预加载注入：public/preload/services.js在渲染进程中注入window.services
- 类型声明：jsconfig.json引入utools-api-types，提供window.utools的类型提示
- 运行时依赖：package.json包含utools-api-types与开发工具

```mermaid
graph LR
PJ["plugin.json"] --> PRE["preload/services.js"]
PJ --> APP["App.vue"]
APP --> VT["VariableTranslator/index.vue"]
APP --> CS["CodeSnippet/index.vue"]
APP --> EP["EnglishPhoneticHelper/index.vue"]
JS["jsconfig.json"] --> TYPES["utools-api-types"]
PKG["package.json"] --> TYPES
```

图表来源
- [public/plugin.json](file://public/plugin.json#L1-L50)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/App.vue](file://src/App.vue#L1-L39)
- [jsconfig.json](file://jsconfig.json#L1-L12)
- [package.json](file://package.json#L1-L19)

章节来源
- [public/plugin.json](file://public/plugin.json#L1-L50)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [jsconfig.json](file://jsconfig.json#L1-L12)
- [package.json](file://package.json#L1-L19)

## 性能考量
- 防抖与即时翻译：组件对输入变化采用防抖策略，减少网络请求与UI重绘开销
- 批量读取：db.allDocs用于一次性加载数据，避免多次往返
- 剪贴板与通知：合理使用showNotification与copyText，避免频繁弹窗影响体验
- 资源释放：组件卸载时清理事件监听与定时器，防止内存泄漏

[本节为通用指导，不涉及具体文件分析]

## 故障排查指南
- 事件未触发
  - 确认onPluginEnter/onPluginOut已正确注册
  - 检查action.code是否与features中code一致
- db读写异常
  - 检查db.get/put返回值，捕获异常并记录日志
  - 确认db键名与数据结构一致
- 界面通知/剪贴板失败
  - 确认showNotification/copyText可用性
  - 检查权限与沙箱限制
- 文件写入失败
  - 检查getPath返回路径是否存在
  - 确认目标目录写权限

章节来源
- [src/App.vue](file://src/App.vue#L1-L39)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L214-L273)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L214-L256)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L211-L262)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)

## 结论
本项目完整演示了uTools插件中window.utools对象的典型用法：
- 通过onPluginEnter/onPluginOut建立插件生命周期与路由分发
- 通过getPath实现跨平台文件操作
- 通过db实现轻量级本地持久化
- 通过界面API提升交互体验
- 通过预加载脚本扩展Node能力，实现更丰富的文件操作

在安全沙箱与权限控制方面，建议：
- 严格限制db使用范围，避免敏感数据泄露
- 对外部API调用进行鉴权与错误兜底
- 对用户输入进行校验与最小权限原则
- 合理使用showNotification与剪贴板API，避免滥用

[本节为总结性内容，不涉及具体文件分析]

## 附录

### API使用要点速查
- 事件与生命周期
  - onPluginEnter：注册插件进入事件，接收action（含code、payload、type）
  - onPluginOut：注册插件退出事件，清理状态
- 路径与文件
  - getPath('downloads')：获取下载目录
  - 预加载注入：readFile、writeTextFile、writeImageFile
- 数据存储
  - db.get/_id：读取单条记录
  - db.put({ _id, data })：写入/更新记录
  - db.allDocs(prefix)：批量读取文档
  - db.remove(_id)：删除记录
- 界面控制
  - showNotification：显示通知
  - copyText：复制文本
  - hideMainWindowPasteText：隐藏主窗口并粘贴文本

章节来源
- [src/App.vue](file://src/App.vue#L1-L39)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L214-L273)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L214-L256)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L211-L262)