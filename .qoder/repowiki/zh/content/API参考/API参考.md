# API参考

<cite>
**本文引用的文件**
- [public/preload/services.js](file://public/preload/services.js)
- [src/main.js](file://src/main.js)
- [src/App.vue](file://src/App.vue)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue)
- [public/plugin.json](file://public/plugin.json)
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
本文件为项目“SnToolCollection”的完整API参考，覆盖以下方面：
- uTools提供的window.utools API在项目中的具体应用，如db API用于数据持久化、onPluginEnter/onPluginOut用于插件生命周期控制、copyText/notify等系统交互API。
- preload/services.js中向渲染进程注入的Node.js能力（文件读写、路径拼接等），以及其安全调用方式。
- src/main.js中通过createApp初始化Vue应用的API调用细节。
- 对每个API提供方法签名、参数说明、返回值类型与使用示例，并强调跨进程通信（IPC）的安全注意事项与错误处理策略。

## 项目结构
项目采用uTools插件结构，主入口通过plugin.json声明，preload脚本注入Node能力，渲染进程由Vue应用承载。

```mermaid
graph TB
subgraph "uTools 插件"
P["plugin.json<br/>声明主入口与preload"]
Pre["preload/services.js<br/>注入 window.services 与 window.exports"]
HTML["index.html<br/>挂载 Vue 应用"]
end
subgraph "渲染进程"
App["App.vue<br/>路由与生命周期"]
VT["VariableTranslator/index.vue<br/>db存取、网络请求"]
CS["CodeSnippet/index.vue<br/>db存取、文件导入导出"]
EP["EnglishPhoneticHelper/index.vue<br/>db存取、网络请求"]
end
subgraph "Node 进程"
FS["Node fs/path<br/>文件读写与路径拼接"]
end
P --> Pre
P --> HTML
HTML --> App
App --> VT
App --> CS
App --> EP
Pre --> FS
```

图表来源
- [public/plugin.json](file://public/plugin.json#L1-L50)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/App.vue](file://src/App.vue#L1-L39)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L1-L120)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L1-L120)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L1-L120)

章节来源
- [public/plugin.json](file://public/plugin.json#L1-L50)
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/main.js](file://src/main.js#L1-L6)
- [src/App.vue](file://src/App.vue#L1-L39)

## 核心组件
- preload/services.js：向渲染进程注入window.services对象，提供文件读取、文本/图片写入到下载目录的能力，并通过window.exports声明插件功能。
- src/App.vue：订阅window.utools.onPluginEnter/onPluginOut，根据插件命令切换路由并将action.payload传递给各功能组件。
- 各功能组件：
  - VariableTranslator：使用window.utools.db进行配置与历史数据持久化，使用fetch进行网络请求。
  - CodeSnippet：使用window.utools.db进行片段数据持久化，使用window.utools.copyText/notify等系统交互API，实现导入导出与复制粘贴。
  - EnglishPhoneticHelper：使用window.utools.db进行配置与历史数据持久化，使用fetch进行网络请求。
- src/main.js：通过createApp初始化Vue应用并挂载到DOM。

章节来源
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/App.vue](file://src/App.vue#L1-L39)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L1-L120)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L1-L120)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L1-L120)
- [src/main.js](file://src/main.js#L1-L6)

## 架构总览
渲染进程通过preload注入的window.services与window.utools与Node进程进行有限的、受控的交互。uTools负责插件生命周期与系统交互，preload提供基础文件能力，Vue应用承载业务逻辑。

```mermaid
sequenceDiagram
participant U as "uTools 主进程"
participant Pre as "preload/services.js"
participant R as "渲染进程(Vue)"
participant FS as "Node fs/path"
U->>Pre : 注入 preload
Pre->>FS : 初始化 fs/path
R->>Pre : 调用 window.services.readFile/writeTextFile/writeImageFile
Pre->>FS : 执行同步文件读写
FS-->>Pre : 返回结果/抛出异常
Pre-->>R : 返回结果/错误信息
R->>U : 调用 window.utools.db.put/get/allDocs/remove
U-->>R : 返回数据库操作结果
R->>U : 调用 window.utools.copyText/showNotification
U-->>R : 执行系统交互
```

图表来源
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L200-L260)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L200-L260)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L210-L260)

## 详细组件分析

### preload/services.js API参考
- 目标：向渲染进程暴露有限的Node能力，避免直接在渲染进程使用Node API带来的安全风险。
- 注入对象：window.services
  - 方法签名
    - readFile(file): string
      - 参数
        - file: string，文件绝对路径
      - 返回值
        - string，UTF-8解码后的文件内容
      - 使用示例
        - 在组件中调用 window.services.readFile('/path/to/file.txt')
      - 安全要点
        - 仅允许读取明确传入的文件路径，避免目录遍历
        - 不暴露写入接口，防止任意路径写入
  - 方法签名
    - writeTextFile(text): string
      - 参数
        - text: string，要写入的文本
      - 返回值
        - string，生成的文件绝对路径（下载目录）
      - 使用示例
        - 在组件中调用 window.services.writeTextFile('Hello World')
      - 安全要点
        - 仅写入到下载目录，文件名基于时间戳生成，避免覆盖
        - 以UTF-8编码写入
  - 方法签名
    - writeImageFile(base64Url): string
      - 参数
        - base64Url: string，形如"data:image/png;base64,..."的图片数据
      - 返回值
        - string，生成的文件绝对路径（下载目录）
      - 使用示例
        - 在组件中调用 window.services.writeImageFile('data:image/...;base64,...')
      - 安全要点
        - 严格校验base64Url前缀，提取扩展名并限制长度
        - 仅写入到下载目录，避免任意路径写入
- 注入对象：window.exports
  - 作用：声明插件功能，如translator的enter回调，将payload传递给渲染进程
  - 使用示例
    - 在App.vue中订阅window.utools.onPluginEnter，根据action.code切换路由，并将action传递给子组件

章节来源
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/App.vue](file://src/App.vue#L1-L39)

### src/main.js API参考
- 目标：初始化Vue应用并挂载到DOM
- API调用
  - createApp(App).mount('#app')
    - 参数
      - App: Vue根组件
      - '#app': DOM挂载点
    - 返回值
      - Vue应用实例
    - 使用示例
      - 在main.js中执行上述调用
- 安全与错误处理
  - 无特殊IPC调用，错误主要来自DOM不存在或组件初始化异常
  - 建议在挂载前确保DOM存在，或在开发环境增加容错日志

章节来源
- [src/main.js](file://src/main.js#L1-L6)

### src/App.vue API参考
- 目标：管理插件生命周期与路由切换，接收uTools传入的action并传递给子组件
- API调用
  - window.utools.onPluginEnter((action) => {...})
    - 参数
      - action: object，包含code、payload等
    - 返回值
      - 无
    - 使用示例
      - 在onMounted中注册，根据action.code设置route，并将action赋给enterAction
  - window.utools.onPluginOut((isKill) => {...})
    - 参数
      - isKill: boolean，插件退出标志
    - 返回值
      - 无
    - 使用示例
      - 在onMounted中注册，清理route
- 安全与错误处理
  - 仅订阅生命周期事件，不进行IPC调用
  - 建议对action进行基本校验，避免空payload导致的异常

章节来源
- [src/App.vue](file://src/App.vue#L1-L39)

### VariableTranslator/index.vue API参考
- 目标：将中文翻译为多种编程命名风格，支持API配置与历史记录持久化
- uTools数据库API
  - window.utools.db.put(doc)
    - 参数
      - doc: object，包含_id与data
    - 返回值
      - object，包含ok等字段
    - 使用示例
      - 保存API配置与历史记录
  - window.utools.db.get(_id)
    - 参数
      - _id: string，文档ID
    - 返回值
      - object，文档内容或null
    - 使用示例
      - 加载API配置与历史记录
- 网络请求API
  - fetch(endpoint, { method, headers, body })
    - 参数
      - endpoint: string，API端点
      - options: object，包含headers与body
    - 返回值
      - Promise<Response>
    - 使用示例
      - 发送JSON请求，解析choices.message.content
- 系统交互API
  - window.utools.copyText(text)
    - 参数
      - text: string
    - 返回值
      - 无
    - 使用示例
      - 复制翻译结果
  - window.utools.showNotification(message)
    - 参数
      - message: string
    - 返回值
      - 无
    - 使用示例
      - 导入/导出/保存后的提示
- 安全与错误处理
  - fetch需检查response.ok，解析JSON时捕获异常
  - db操作需捕获异常并提示用户
  - 复制/通知API调用失败时记录错误并提示

章节来源
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L200-L260)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L297-L353)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L355-L366)

### CodeSnippet/index.vue API参考
- 目标：管理代码片段，支持增删改查、导入导出、主题切换与复制粘贴
- uTools数据库API
  - window.utools.db.allDocs(prefix)
    - 参数
      - prefix: string，文档ID前缀
    - 返回值
      - array，文档数组
    - 使用示例
      - 加载所有片段
  - window.utools.db.put(doc)
    - 参数
      - doc: object，包含_id与data
    - 返回值
      - object，包含ok等字段
    - 使用示例
      - 保存/更新片段
  - window.utools.db.get(id)
    - 参数
      - id: string，文档ID
    - 返回值
      - object，文档内容或null
    - 使用示例
      - 删除前读取文档
  - window.utools.db.remove(id)
    - 参数
      - id: string，文档ID
    - 返回值
      - object，包含ok/error等字段
    - 使用示例
      - 删除片段
- 系统交互API
  - window.utools.copyText(text)
    - 参数
      - text: string
    - 返回值
      - 无
    - 使用示例
      - 复制代码
  - window.utools.hideMainWindowPasteText(text)
    - 参数
      - text: string
    - 返回值
      - 无
    - 使用示例
      - 复制并粘贴到目标应用
  - window.utools.showNotification(message)
    - 参数
      - message: string
    - 返回值
      - 无
    - 使用示例
      - 保存/删除/导入后的提示
- 文件导入导出API
  - FileReader.readAsText(file)
    - 参数
      - file: File对象
    - 返回值
      - 无
    - 使用示例
      - 读取JSON备份文件
- 安全与错误处理
  - db操作需捕获异常并提示用户
  - 导入文件需校验格式并提示失败原因
  - 复制/粘贴/通知API调用失败时记录错误并提示

章节来源
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L200-L260)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L340-L351)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L368-L441)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L443-L511)

### EnglishPhoneticHelper/index.vue API参考
- 目标：为英文单词生成谐音记忆方案，支持API配置与历史记录持久化
- uTools数据库API
  - window.utools.db.put(doc)
    - 参数
      - doc: object，包含_id与data
    - 返回值
      - object，包含ok等字段
    - 使用示例
      - 保存API配置与历史记录
  - window.utools.db.get(_id)
    - 参数
      - _id: string，文档ID
    - 返回值
      - object，文档内容或null
    - 使用示例
      - 加载API配置与历史记录
- 网络请求API
  - fetch(endpoint, { method, headers, body })
    - 参数
      - endpoint: string，API端点
      - options: object，包含headers与body
    - 返回值
      - Promise<Response>
    - 使用示例
      - 发送JSON请求，解析choices.message.content
- 系统交互API
  - window.utools.copyText(text)
    - 参数
      - text: string
    - 返回值
      - 无
    - 使用示例
      - 复制谐音或完整结果
  - window.utools.showNotification(message)
    - 参数
      - message: string
    - 返回值
      - 无
    - 使用示例
      - 生成/复制/导出后的提示
- 安全与错误处理
  - fetch需检查response.ok，解析JSON时捕获异常
  - db操作需捕获异常并提示用户
  - 复制/通知API调用失败时记录错误并提示

章节来源
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L210-L260)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L280-L355)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L357-L389)

## 依赖关系分析
- 构建与类型
  - package.json声明了Vue、CryptoJS、highlight.js等依赖，以及utools-api-types类型声明
  - jsconfig.json引入utools-api-types，为window.utools提供类型提示
- 插件配置
  - plugin.json声明main、preload、features等，其中preload指向public/preload/services.js

```mermaid
graph LR
Pkg["package.json<br/>依赖声明"] --> Vue["Vue"]
Pkg --> Crypto["CryptoJS"]
Pkg --> HL["highlight.js"]
Pkg --> Types["utools-api-types"]
JSConf["jsconfig.json<br/>类型声明"] --> Types
Plugin["plugin.json<br/>main/preload/features"] --> Pre["preload/services.js"]
Plugin --> HTML["index.html"]
```

图表来源
- [package.json](file://package.json#L1-L19)
- [jsconfig.json](file://jsconfig.json#L1-L12)
- [public/plugin.json](file://public/plugin.json#L1-L50)

章节来源
- [package.json](file://package.json#L1-L19)
- [jsconfig.json](file://jsconfig.json#L1-L12)
- [public/plugin.json](file://public/plugin.json#L1-L50)

## 性能考量
- preload注入的window.services为同步文件操作，适合小文件读写；大文件建议异步处理或拆分读取，避免阻塞UI。
- 网络请求（fetch）应设置合理的超时与重试策略，避免长时间等待。
- db操作批量写入时建议合并请求，减少IPC往返次数。
- 导入导出文件时注意内存占用，大文件建议流式处理或分块读取。

## 故障排查指南
- preload services调用失败
  - 检查文件路径是否有效，是否存在权限问题
  - 确认writeImageFile的base64Url格式是否正确
- db操作失败
  - 捕获异常并检查返回的error字段
  - 确认文档ID与_rev是否正确
- 网络请求失败
  - 检查endpoint、apiKey、model配置
  - 捕获response.ok判断与JSON解析异常
- 系统交互失败
  - clipboard与通知API在某些环境下可能受限，需降级提示

章节来源
- [public/preload/services.js](file://public/preload/services.js#L1-L40)
- [src/VariableTranslator/index.vue](file://src/VariableTranslator/index.vue#L297-L353)
- [src/CodeSnippet/index.vue](file://src/CodeSnippet/index.vue#L200-L260)
- [src/EnglishPhoneticHelper/index.vue](file://src/EnglishPhoneticHelper/index.vue#L280-L355)

## 结论
本项目通过preload/services.js与uTools API实现了安全可控的跨进程通信：preload提供有限的Node能力，uTools负责插件生命周期与系统交互，Vue应用承载业务逻辑。各功能组件均遵循最小权限原则与错误处理策略，确保在复杂场景下的稳定性与安全性。

## 附录
- 跨进程通信（IPC）安全注意事项
  - 仅通过window.utools与window.services暴露必要能力，避免直接在渲染进程使用Node API
  - 对用户输入与文件路径进行严格校验，防止路径遍历与注入
  - 对网络请求进行超时与重试控制，避免长时间阻塞
  - 对db操作进行异常捕获与用户提示，避免静默失败
- 最佳实践
  - 在组件中统一处理错误与提示，避免错误信息泄漏
  - 对敏感数据（API Key）进行本地存储时，优先使用uTools db而非localStorage
  - 对大文件操作采用异步与分块策略，提升用户体验