# 插件配置 (plugin.json)

<cite>
**本文引用的文件**
- [plugin.json](file://public/plugin.json)
- [services.js](file://public/preload/services.js)
- [index.html](file://index.html)
- [App.vue](file://src/App.vue)
- [index.vue（密码令牌保险箱）](file://src/CryptographicToken/index.vue)
- [index.vue（变量翻译助手）](file://src/VariableTranslator/index.vue)
- [index.vue（代码片段管理器）](file://src/CodeSnippet/index.vue)
- [index.vue（英语谐音助手）](file://src/EnglishPhoneticHelper/index.vue)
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
本文围绕 uTools 插件配置文件 plugin.json 在 SnToolCollection 中的作用进行系统化说明。重点解释：
- main 字段指向的入口文件 index.html 如何加载应用；
- preload 字段指定的预加载脚本 public/preload/services.js 如何扩展桌面能力；
- features 数组中每个功能项的 code、explain、mainHide 和 cmds 字段的含义及联动关系；
- 如何通过命令触发功能入口，以及覆盖型命令（type: over）的工作机制；
- 与 App.vue 中 onPluginEnter 事件处理函数的协同，实现“命令到组件”的映射。

## 项目结构
SnToolCollection 采用前端单页应用（SPA）形式，通过 uTools 插件桥接运行环境。关键文件与职责如下：
- public/plugin.json：uTools 插件配置，定义入口页面、预加载脚本、功能清单与命令别名。
- public/preload/services.js：预加载脚本，向渲染进程注入 Node 能力与窗口服务，并为特定功能提供参数透传。
- index.html：uTools 插件的 HTML 入口，挂载 Vue 应用。
- src/App.vue：应用根组件，订阅 uTools 的 onPluginEnter/onPluginOut 事件，根据 action.code 动态渲染对应功能组件。
- 各功能组件：src/CryptographicToken/index.vue、src/VariableTranslator/index.vue、src/CodeSnippet/index.vue、src/EnglishPhoneticHelper/index.vue，分别对应 features 中的不同 code。

```mermaid
graph TB
subgraph "uTools 插件"
CFG["plugin.json<br/>定义入口与功能清单"]
PRE["preload/services.js<br/>注入 Node/桌面能力"]
end
subgraph "应用入口"
HTML["index.html<br/>挂载 Vue 应用"]
APP["src/App.vue<br/>订阅 onPluginEnter/onPluginOut"]
end
subgraph "功能组件"
JIAMI["密码令牌保险箱<br/>code=jiami"]
TRANSLATOR["变量翻译助手<br/>code=translator"]
SNIPPET["代码片段管理器<br/>code=code-snippet"]
PHONETIC["英语谐音助手<br/>code=phonetic"]
end
CFG --> HTML
PRE --> HTML
HTML --> APP
APP --> JIAMI
APP --> TRANSLATOR
APP --> SNIPPET
APP --> PHONETIC
```

图表来源
- [plugin.json](file://public/plugin.json#L1-L50)
- [services.js](file://public/preload/services.js#L1-L40)
- [index.html](file://index.html#L1-L12)
- [App.vue](file://src/App.vue#L1-L39)

章节来源
- [plugin.json](file://public/plugin.json#L1-L50)
- [index.html](file://index.html#L1-L12)
- [App.vue](file://src/App.vue#L1-L39)

## 核心组件
- 插件配置（plugin.json）
  - main：指向 index.html，作为 uTools 插件的渲染入口。
  - preload：指向 public/preload/services.js，提供 Node 能力与窗口服务。
  - features：定义多个功能项，每项包含 code、explain、mainHide、cmds。
- 预加载脚本（services.js）
  - 注入 window.services：提供文件读写、图片写入等能力。
  - 注入 window.exports：为特定 code 提供参数透传（如 translator）。
- 应用入口（index.html）
  - 引入 /src/main.js，启动 Vue 应用。
- 应用根组件（App.vue）
  - 订阅 window.utools.onPluginEnter/onPluginOut，将 action.code 映射到对应组件。
- 功能组件
  - 通过 props 接收 enterAction，实现从 uTools 命令到组件内部状态的联动。

章节来源
- [plugin.json](file://public/plugin.json#L1-L50)
- [services.js](file://public/preload/services.js#L1-L40)
- [index.html](file://index.html#L1-L12)
- [App.vue](file://src/App.vue#L1-L39)

## 架构总览
uTools 插件生命周期与应用渲染流程如下：

```mermaid
sequenceDiagram
participant U as "uTools"
participant C as "plugin.json"
participant P as "preload/services.js"
participant H as "index.html"
participant V as "src/App.vue"
participant F as "功能组件"
U->>C : 读取插件配置
U->>P : 加载预加载脚本
U->>H : 打开插件窗口并加载入口
H->>V : 初始化 Vue 应用
U->>V : onPluginEnter(action)
V->>V : 设置 route=action.code
V->>F : 渲染对应功能组件
F->>F : 接收 enterAction 并处理 payload
```

图表来源
- [plugin.json](file://public/plugin.json#L1-L50)
- [services.js](file://public/preload/services.js#L1-L40)
- [index.html](file://index.html#L1-L12)
- [App.vue](file://src/App.vue#L1-L39)

## 详细组件分析

### 插件配置（plugin.json）详解
- main
  - 指向 index.html，uTools 会以该页面作为插件渲染入口。
- preload
  - 指向 public/preload/services.js，用于向渲染进程注入 Node 能力与窗口服务。
- development.main
  - 开发模式下指向 http://localhost:5173，便于本地调试。
- features 数组
  - code：功能唯一标识符，与 App.vue 中的路由判断一致。
  - explain：在 uTools 中显示的功能名称。
  - mainHide：为 true 时表示该功能不在主面板显示，仅通过命令触发。
  - cmds：命令别名数组，支持普通字符串命令与覆盖型命令（type: over）。

章节来源
- [plugin.json](file://public/plugin.json#L1-L50)

### 预加载脚本（public/preload/services.js）能力
- 注入 window.services
  - readFile：读取文件内容。
  - writeTextFile：将文本写入下载目录。
  - writeImageFile：将 base64 图片写入下载目录。
- 注入 window.exports
  - 针对 code=translator 的功能，提供 mode: 'none' 与 enter 回调，将搜索框文本透传到 Vue 组件。

章节来源
- [services.js](file://public/preload/services.js#L1-L40)

### 应用入口（index.html）
- 引入 /src/main.js，启动 Vue 应用，挂载到 #app 容器。

章节来源
- [index.html](file://index.html#L1-L12)

### 根组件（App.vue）与命令到组件的映射
- onPluginEnter
  - 订阅 uTools 进入事件，将 action.code 作为路由标识，同时保存 action 以便子组件使用。
- onPluginOut
  - 插件退出时清空路由，避免残留渲染。
- 条件渲染
  - 根据 route 的值渲染对应功能组件，实现“命令到组件”的映射。

```mermaid
flowchart TD
Start(["onPluginEnter 触发"]) --> SetRoute["设置 route=action.code"]
SetRoute --> Render{"匹配到对应组件？"}
Render --> |是| MountComp["渲染对应功能组件"]
Render --> |否| Idle["保持空闲"]
MountComp --> PassAction["组件接收 enterAction"]
PassAction --> End(["完成"])
Idle --> End
```

图表来源
- [App.vue](file://src/App.vue#L1-L39)

章节来源
- [App.vue](file://src/App.vue#L1-L39)

### 功能组件与命令参数的联动
- 变量翻译助手（code=translator）
  - 通过 props 接收 enterAction，在 watch 中处理 action.payload，支持字符串与对象两种 payload 形式。
  - 支持 type: over 的覆盖型命令，从搜索框文本透传到组件输入框。
- 代码片段管理器（code=code-snippet）
  - 支持从 enterAction.payload 预填充代码编辑对话框。
  - 支持 type: over 的覆盖型命令，将搜索关键词预填到搜索框。
- 英语谐音助手（code=phonetic）
  - 支持从 enterAction.payload 预填单词输入框，自动触发生成。
- 密码令牌保险箱（code=jiami）
  - 通过 App.vue 的条件渲染进行展示，配合预加载脚本提供的桌面能力进行文件读写。

章节来源
- [index.vue（变量翻译助手）](file://src/VariableTranslator/index.vue#L410-L464)
- [index.vue（代码片段管理器）](file://src/CodeSnippet/index.vue#L257-L274)
- [index.vue（英语谐音助手）](file://src/EnglishPhoneticHelper/index.vue#L543-L582)
- [index.vue（密码令牌保险箱）](file://src/CryptographicToken/index.vue#L1-L120)

### 命令别名与覆盖型命令（type: over）
- 普通字符串命令
  - 通过 features.cmds 中的字符串触发功能，例如“密码令牌”、“translator”等。
- 覆盖型命令（type: over）
  - 通过对象形式定义 label 与 type: over，表示覆盖当前搜索框内容并触发功能。
  - 预加载脚本 window.exports 为特定 code 提供 enter 回调，将 payload 传递给组件。
  - 组件通过 watch(props.enterAction) 接收 payload，区分 action.type 并处理字符串或对象 payload。

章节来源
- [plugin.json](file://public/plugin.json#L1-L50)
- [services.js](file://public/preload/services.js#L26-L40)
- [index.vue（变量翻译助手）](file://src/VariableTranslator/index.vue#L416-L454)
- [index.vue（代码片段管理器）](file://src/CodeSnippet/index.vue#L592-L611)
- [index.vue（英语谐音助手）](file://src/EnglishPhoneticHelper/index.vue#L543-L582)

### 如何添加新功能入口
- 在 plugin.json 的 features 数组中新增一项：
  - code：功能唯一标识符（需与 App.vue 的条件渲染一致）。
  - explain：在 uTools 中显示的名称。
  - mainHide：是否隐藏在主面板（true 表示仅通过命令触发）。
  - cmds：命令别名数组，可包含字符串与覆盖型命令对象。
- 在 src/App.vue 中增加对应的条件渲染分支，将 route 与 code 对齐。
- 如需参数透传，可在 public/preload/services.js 中为该 code 注入 window.exports 的 enter 回调，将 payload 传递给组件。

章节来源
- [plugin.json](file://public/plugin.json#L1-L50)
- [App.vue](file://src/App.vue#L22-L38)
- [services.js](file://public/preload/services.js#L26-L40)

### 如何修改命令别名或调整图标显示
- 修改命令别名
  - 直接在 features.cmds 中增删字符串或覆盖型命令对象。
- 调整图标显示
  - 插件配置中未包含 logo 字段的直接定义，但存在 logo.png 文件。若需在 uTools 中显示图标，可在插件配置中补充 logo 字段指向图标路径。

章节来源
- [plugin.json](file://public/plugin.json#L1-L50)

## 依赖分析
- 插件配置依赖
  - main 指向 index.html，preload 指向 services.js。
  - features 中的 code 必须与 App.vue 的条件渲染一致。
- 预加载脚本依赖
  - 注入 window.services 与 window.exports，供组件通过 window.utools/db 等 API 使用。
- 应用依赖
  - App.vue 依赖 window.utools.onPluginEnter/onPluginOut 事件。
  - 功能组件依赖 props.enterAction 与 window.utools.db/window.utools.copyText 等 API。

```mermaid
graph LR
CFG["plugin.json"] --> HTML["index.html"]
CFG --> PRE["preload/services.js"]
HTML --> APP["src/App.vue"]
APP --> JIAMI["密码令牌保险箱"]
APP --> TRANSLATOR["变量翻译助手"]
APP --> SNIPPET["代码片段管理器"]
APP --> PHONETIC["英语谐音助手"]
PRE --> APP
```

图表来源
- [plugin.json](file://public/plugin.json#L1-L50)
- [services.js](file://public/preload/services.js#L1-L40)
- [index.html](file://index.html#L1-L12)
- [App.vue](file://src/App.vue#L1-L39)

章节来源
- [plugin.json](file://public/plugin.json#L1-L50)
- [services.js](file://public/preload/services.js#L1-L40)
- [index.html](file://index.html#L1-L12)
- [App.vue](file://src/App.vue#L1-L39)

## 性能考虑
- 预加载脚本仅注入必要能力，避免在渲染进程中执行重型任务。
- 组件内部使用防抖与延迟策略减少不必要的网络请求与 UI 更新。
- 通过 mainHide=true 将功能隐藏在主面板，降低初始渲染负担。

## 故障排查指南
- 插件无法打开或空白
  - 检查 main 是否指向 index.html，preload 是否指向 services.js。
  - 确认 index.html 中的 /src/main.js 路径正确。
- 命令无法触发功能
  - 检查 features.cmds 中是否存在目标命令别名。
  - 确认 code 与 App.vue 的条件渲染一致。
- 参数未透传到组件
  - 检查 public/preload/services.js 中是否为对应 code 注入了 enter 回调。
  - 确认组件 props.enterAction 的 watch 是否正确处理 payload。
- 数据持久化问题
  - 确认组件使用 window.utools.db 进行数据存取，并在 onMounted 中加载配置。

章节来源
- [plugin.json](file://public/plugin.json#L1-L50)
- [services.js](file://public/preload/services.js#L1-L40)
- [index.html](file://index.html#L1-L12)
- [App.vue](file://src/App.vue#L1-L39)
- [index.vue（变量翻译助手）](file://src/VariableTranslator/index.vue#L213-L249)
- [index.vue（英语谐音助手）](file://src/EnglishPhoneticHelper/index.vue#L235-L252)

## 结论
plugin.json 在 SnToolCollection 中承担“入口与功能清单”的双重角色：通过 main 与 preload 定义渲染入口与桌面能力扩展，通过 features 定义命令别名与覆盖型命令，最终与 App.vue 的 onPluginEnter 事件协同，实现“命令到组件”的无缝映射。services.js 则为组件提供必要的 Node/桌面能力与参数透传通道。遵循上述约定，即可稳定地添加新功能入口、调整命令别名与图标显示。

## 附录
- package.json 中包含 Vue、highlight.js、crypto-js 等依赖，确保组件功能正常运行。

章节来源
- [package.json](file://package.json#L1-L19)