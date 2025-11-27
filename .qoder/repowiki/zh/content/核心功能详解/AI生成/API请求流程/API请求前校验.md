# API请求前校验

<cite>
**本文引用的文件**
- [index.vue](file://src/EnglishPhoneticHelper/index.vue)
- [App.vue](file://src/App.vue)
- [main.js](file://src/main.js)
- [services.js](file://public/preload/services.js)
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

## 简介
本文件聚焦于“API请求发起前”的多重校验机制，系统性说明如下要点：
- 如何通过计算属性 isApiConfigured 检查API配置的完整性（endpoint 和 apiKey 非空）
- 输入验证逻辑 validateInput 函数如何实时检测用户输入的合法性（字符类型、长度限制）
- 在 generate 函数中如何执行最终的前置校验（空值、长度、字符格式、API配置状态）
- 校验失败时的错误提示机制与用户体验设计

该实现采用 Vue 3 组合式 API，配合 uTools 插件运行环境，通过 watch 与防抖策略实现“输入即译”的交互体验，并在 UI 层以状态栏、错误卡片与输入提示的方式反馈校验结果。

## 项目结构
- 入口应用由 main.js 创建根实例，挂载 App.vue
- App.vue 作为路由分发容器，根据 uTools 进程事件切换到具体功能页
- 英语谐音助手页面由 EnglishPhoneticHelper/index.vue 实现，包含 API 配置、输入校验、生成流程与结果展示
- public/preload/services.js 注入 Node 能力供 uTools 插件使用（与本主题关系不大）

```mermaid
graph TB
A["main.js<br/>创建应用"] --> B["App.vue<br/>路由分发"]
B --> C["EnglishPhoneticHelper/index.vue<br/>输入校验/生成流程"]
D["services.js<br/>uTools 预加载服务"] -.-> B
```

图表来源
- [main.js](file://src/main.js#L1-L6)
- [App.vue](file://src/App.vue#L1-L25)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L1-L120)

章节来源
- [main.js](file://src/main.js#L1-L6)
- [App.vue](file://src/App.vue#L1-L25)
- [package.json](file://package.json#L1-L19)

## 核心组件
- 计算属性 isApiConfigured：用于判断 API 配置是否完整（endpoint 与 apiKey 均非空）
- 输入验证函数 validateInput：实时校验用户输入的字符类型与长度上限
- 生成函数 generate：在请求前执行最终校验（空值、长度、字符格式、API配置状态），并在失败时设置错误提示

章节来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L200-L210)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L261-L284)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L304-L402)

## 架构总览
下图展示了“输入变更 -> 自动翻译 -> 前置校验 -> API请求”的端到端流程。

```mermaid
sequenceDiagram
participant U as "用户"
participant V as "index.vue<br/>组件"
participant W as "watch(word)"
participant G as "generate()"
participant F as "fetch(API)"
participant E as "错误提示"
U->>V : 输入英文单词
V->>W : 触发 watch(word)
W->>G : 防抖后调用 generate()
G->>G : 校验空值/长度/字符格式
G->>G : 检查 isApiConfigured
alt 配置不完整或校验失败
G-->>E : 设置错误消息
else 可发起请求
G->>F : POST 请求到 endpoint
F-->>G : 返回响应
G-->>V : 更新结果/缓存/历史
end
```

图表来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L566-L604)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L304-L402)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L200-L210)

## 详细组件分析

### 计算属性 isApiConfigured：API配置完整性检查
- 作用：判断 API 配置是否可用，仅当 endpoint 与 apiKey 均存在时返回真值
- 影响范围：影响 UI 状态提示（未配置时显示“请先配置 API”）、触发自动翻译的前提条件

```mermaid
flowchart TD
Start(["进入 isApiConfigured"]) --> CheckEndpoint["检查 endpoint 是否非空"]
CheckEndpoint --> EndpointOk{"endpoint 非空？"}
EndpointOk --> |否| ReturnFalse["返回 false"]
EndpointOk --> |是| CheckApiKey["检查 apiKey 是否非空"]
CheckApiKey --> ApiKeyOk{"apiKey 非空？"}
ApiKeyOk --> |否| ReturnFalse
ApiKeyOk --> |是| ReturnTrue["返回 true"]
```

图表来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L200-L210)

章节来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L200-L210)

### 输入验证函数 validateInput：实时字符与长度校验
- 触发时机：用户输入时通过 @input 事件实时调用
- 校验规则：
  - 长度上限：最多 50 个字符；超限则截断并提示
  - 字符类型：仅允许中文、英文字母、空格、连字符；非法字符会被移除并提示
- 用户体验：即时反馈错误提示，同时通过截断或过滤保证输入合法

```mermaid
flowchart TD
Enter(["进入 validateInput"]) --> GetVal["获取当前输入值"]
GetVal --> LenCheck["检查长度是否超过 50"]
LenCheck --> Over{"超过 50？"}
Over --> |是| SetErrLen["设置长度错误提示并截断至 50"]
Over --> |否| PatternCheck["正则匹配允许字符集"]
PatternCheck --> Valid{"匹配成功？"}
Valid --> |否| Filter["移除非法字符并设置提示"]
Valid --> |是| ClearErr["清除错误提示"]
SetErrLen --> End(["结束"])
Filter --> End
ClearErr --> End
```

图表来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L261-L284)

章节来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L56-L62)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L261-L284)

### 生成函数 generate：最终前置校验与错误提示
- 触发时机：watch(word) 防抖后调用；或在手动输入场景下由用户按键触发
- 最终校验清单：
  - 空值：若单词为空，清空结果并返回
  - 长度：超过 50 字符则报错
  - 字符格式：仅允许中文、英文字母、空格、连字符
  - API 配置：isApiConfigured 为假时提示“请先配置 API”
- 错误提示机制：
  - 通过 error.ref 设置错误消息，UI 中以错误卡片展示
  - 成功后更新 result、缓存与历史记录
- 用户体验设计：
  - 状态栏根据 isApiConfigured 与输入状态显示“就绪/未配置/翻译中”等提示
  - 输入错误时显示红色提示与输入提示，引导用户修正

```mermaid
flowchart TD
S(["进入 generate"]) --> Trim["去除首尾空白"]
Trim --> IsEmpty{"为空？"}
IsEmpty --> |是| Reset["清空结果并返回"]
IsEmpty --> |否| Len["长度校验 <= 50"]
Len --> LenOK{"通过？"}
LenOK --> |否| ErrLen["设置长度错误并返回"]
LenOK --> Pattern["字符格式校验"]
Pattern --> PatternOK{"通过？"}
PatternOK --> |否| ErrPattern["设置字符错误并返回"]
PatternOK --> Config["检查 isApiConfigured"]
Config --> CfgOK{"配置完整？"}
CfgOK --> |否| ErrCfg["设置配置错误并返回"]
CfgOK --> Fetch["发起 fetch 请求"]
Fetch --> RespOK{"响应 ok？"}
RespOK --> |否| ErrResp["设置响应错误并返回"]
RespOK --> Parse["解析 JSON 并更新 result"]
Parse --> Cache["写入缓存/历史"]
Cache --> Done(["完成"])
Reset --> Done
ErrLen --> Done
ErrPattern --> Done
ErrCfg --> Done
ErrResp --> Done
```

图表来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L304-L402)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L200-L210)

章节来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L566-L604)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L304-L402)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L61-L69)

### 自动翻译与防抖策略
- watch(word)：在用户输入时启动防抖计时器，1.5 秒后自动调用 generate
- 特殊场景：来自 uTools 的输入会立即翻译，但会等待 isApiConfigured 与配置加载完成后才真正发起请求
- 体验优化：输入为空时立即清空结果与错误，避免无意义请求

章节来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L566-L604)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L619-L657)

## 依赖分析
- Vue 3：组合式 API（ref、computed、watch）与生命周期钩子
- uTools 插件运行时：通过 window.utools 与数据库进行配置、历史与缓存的持久化
- 第三方库：crypto-js、highlight.js（与本主题无关）

```mermaid
graph LR
Vue["Vue 3 组合式 API"] --> Comp["组件逻辑<br/>index.vue"]
UTools["uTools 运行时"] --> DB["本地数据库<br/>配置/历史/缓存"]
Comp --> DB
Libs["第三方库"] --> Comp
```

图表来源
- [package.json](file://package.json#L1-L19)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L222-L239)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L243-L259)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L541-L564)

章节来源
- [package.json](file://package.json#L1-L19)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L222-L239)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L243-L259)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L541-L564)

## 性能考虑
- 防抖策略：对输入变更进行 1.5 秒防抖，减少不必要的请求与 UI 抖动
- 缓存：基于 Map 的单词缓存，命中后直接返回结果，避免重复网络请求
- 本地持久化：配置、历史与缓存均使用 uTools 数据库存储，降低网络依赖
- UI 响应：通过状态栏与错误提示即时反馈，避免用户长时间等待

章节来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L566-L604)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L333-L338)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L541-L564)

## 故障排查指南
- API 未配置
  - 现象：状态栏提示“请先配置 API”，generate 直接返回
  - 处理：打开配置面板，填写 endpoint、apiKey、model 后保存
  - 参考路径：[index.vue](file://src/EnglishPhoneticHelper/index.vue#L200-L210)，[index.vue](file://src/EnglishPhoneticHelper/index.vue#L328-L331)
- 输入超长
  - 现象：输入超过 50 字符时被截断并提示
  - 处理：缩短输入或移除多余字符
  - 参考路径：[index.vue](file://src/EnglishPhoneticHelper/index.vue#L266-L269)
- 输入包含非法字符
  - 现象：非法字符被自动移除并提示
  - 处理：仅保留中文、英文字母、空格、连字符
  - 参考路径：[index.vue](file://src/EnglishPhoneticHelper/index.vue#L272-L279)
- 网络请求失败
  - 现象：错误卡片显示“AI 生成失败：HTTP 错误码/状态”
  - 处理：检查 endpoint 与 apiKey、网络连通性与服务端状态
  - 参考路径：[index.vue](file://src/EnglishPhoneticHelper/index.vue#L361-L363)，[index.vue](file://src/EnglishPhoneticHelper/index.vue#L397-L401)
- 复制/导出失败
  - 现象：复制/导出按钮提示失败
  - 处理：检查浏览器权限与系统剪贴板可用性
  - 参考路径：[index.vue](file://src/EnglishPhoneticHelper/index.vue#L405-L415)，[index.vue](file://src/EnglishPhoneticHelper/index.vue#L418-L439)，[index.vue](file://src/EnglishPhoneticHelper/index.vue#L442-L475)

章节来源
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L261-L284)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L304-L402)
- [index.vue](file://src/EnglishPhoneticHelper/index.vue#L404-L475)

## 结论
本项目在“API请求发起前”构建了多层次的校验体系：
- 计算属性 isApiConfigured 保障配置完整性
- 输入验证函数 validateInput 实时拦截非法字符与超长输入
- generate 函数在请求前统一执行空值、长度、字符格式与配置状态的最终校验
- 错误提示与状态栏设计提升了用户体验，使用户能够快速定位问题并修正

上述机制共同确保了请求的可靠性与交互的流畅性，适合在插件环境中稳定运行。