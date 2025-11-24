# 预加载服务API

<cite>
**本文引用的文件**
- [services.js](file://public/preload/services.js)
- [plugin.json](file://public/plugin.json)
- [package.json](file://public/preload/package.json)
- [index.html](file://index.html)
- [vite.config.js](file://vite.config.js)
- [App.vue](file://src/App.vue)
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
本文件面向使用 uTools 插件生态的开发者，系统化文档化预加载脚本 public/preload/services.js 中暴露的 Node.js 原生能力，重点覆盖以下三个方法：
- readFile：同步读取文件内容（UTF-8）
- writeTextFile：将文本写入到下载目录（UTF-8）
- writeImageFile：将 base64 图片写入到下载目录（自动推断扩展名）

文档同时解释这些 API 通过 window.services 注入的安全边界、为何必须在预加载脚本中执行，以及最佳实践（文件编码规范、错误边界处理、性能优化建议）。

## 项目结构
预加载服务位于 public/preload/services.js，并通过插件配置 public/plugin.json 指定为 preload 脚本。渲染进程通过 window.services 调用 Node 能力，从而绕过默认的隔离限制。

```mermaid
graph TB
subgraph "插件配置"
PJ["public/plugin.json<br/>指定 preload 脚本"]
end
subgraph "预加载脚本"
SJS["public/preload/services.js<br/>注入 window.services"]
PKG["public/preload/package.json<br/>CommonJS 环境"]
end
subgraph "渲染进程"
HTML["index.html<br/>加载主应用"]
APP["src/App.vue<br/>路由与入口"]
end
PJ --> SJS
PKG --> SJS
HTML --> APP
APP --> |"通过 window.services 调用"| SJS
```

图表来源
- [plugin.json](file://public/plugin.json#L1-L10)
- [services.js](file://public/preload/services.js#L1-L25)
- [package.json](file://public/preload/package.json#L1-L3)
- [index.html](file://index.html#L1-L12)
- [App.vue](file://src/App.vue#L1-L20)

章节来源
- [plugin.json](file://public/plugin.json#L1-L10)
- [services.js](file://public/preload/services.js#L1-L25)
- [package.json](file://public/preload/package.json#L1-L3)
- [index.html](file://index.html#L1-L12)
- [vite.config.js](file://vite.config.js#L1-L12)

## 核心组件
本节对三个核心方法进行逐项说明，包括函数签名、参数类型、返回值、异常处理与行为约束。

- 方法一：readFile(file)
  - 函数签名：readFile(file: string): string
  - 参数：
    - file: string，目标文件的绝对路径或相对路径（由调用方保证有效）
  - 返回值：
    - string，文件 UTF-8 文本内容
  - 异常处理：
    - 同步读取失败会抛出异常（由底层 fs.readFileSync 抛出）
    - 调用方需捕获并处理错误
  - 行为约束：
    - 仅支持 UTF-8 编码读取
    - 严格同步阻塞，适合小文件或受控场景

- 方法二：writeTextFile(text: string): string
  - 函数签名：writeTextFile(text: string): string
  - 参数：
    - text: string，要写入的文本内容（UTF-8）
  - 返回值：
    - string，最终写入文件的完整路径（下载目录 + 时间戳 + .txt）
  - 异常处理：
    - 同步写入失败会抛出异常（由底层 fs.writeFileSync 抛出）
    - 调用方需捕获并处理错误
  - 行为约束：
    - 写入编码为 UTF-8
    - 文件名基于当前时间戳生成，避免覆盖

- 方法三：writeImageFile(base64Url: string): string | undefined
  - 函数签名：writeImageFile(base64Url: string): string | undefined
  - 参数：
    - base64Url: string，形如 data:image/png;base64,xxxx 的数据 URI
  - 返回值：
    - string：成功时返回写入文件的完整路径（扩展名由 MIME 类型推断）
    - undefined：当输入不符合 data URI 格式时返回
  - 异常处理：
    - 同步写入失败会抛出异常（由底层 fs.writeFileSync 抛出）
    - 调用方需捕获并处理错误
  - 行为约束：
    - 仅接受 data URI 前缀，否则直接返回 undefined
    - 写入编码为 base64
    - 文件名基于当前时间戳 + 扩展名生成

章节来源
- [services.js](file://public/preload/services.js#L7-L23)

## 架构总览
预加载脚本通过 window.services 向渲染进程暴露 Node.js 能力，渲染进程在需要时调用这些方法，从而实现跨上下文的文件读写与图片落盘。

```mermaid
sequenceDiagram
participant Renderer as "渲染进程<br/>src/App.vue"
participant Preload as "预加载脚本<br/>public/preload/services.js"
participant FS as "Node fs 模块"
participant Path as "Node path 模块"
Renderer->>Preload : 调用 window.services.readFile(file)
Preload->>FS : readFileSync(file, { encoding : "utf-8" })
FS-->>Preload : 文本内容
Preload-->>Renderer : 返回字符串
Renderer->>Preload : 调用 window.services.writeTextFile(text)
Preload->>Path : join(downloads, timestamp + ".txt")
Preload->>FS : writeFileSync(path, text, { encoding : "utf-8" })
FS-->>Preload : 成功
Preload-->>Renderer : 返回文件路径
Renderer->>Preload : 调用 window.services.writeImageFile(base64Url)
Preload->>Preload : 解析 data URI 前缀
alt 格式无效
Preload-->>Renderer : 返回 undefined
else 格式有效
Preload->>Path : join(downloads, timestamp + "." + ext)
Preload->>FS : writeFileSync(path, base64Body, { encoding : "base64" })
FS-->>Preload : 成功
Preload-->>Renderer : 返回文件路径
end
```

图表来源
- [services.js](file://public/preload/services.js#L7-L23)
- [plugin.json](file://public/plugin.json#L1-L10)
- [App.vue](file://src/App.vue#L1-L20)

## 详细组件分析

### 1) readFile：同步读取文本文件
- 设计要点
  - 使用 UTF-8 编码读取，适合文本内容
  - 同步阻塞，适合小文件或受控场景
- 调用流程
  - 渲染进程传入文件路径
  - 预加载脚本调用 fs.readFileSync
  - 返回字符串给渲染进程
- 错误处理
  - 任何读取异常（权限、路径不存在、磁盘错误）均向上抛出
  - 调用方应在 try/catch 中处理
- 性能建议
  - 避免在主线程长时间阻塞
  - 仅读取小文件或缓存策略配合

```mermaid
flowchart TD
Start(["调用 readFile"]) --> Validate["校验文件路径"]
Validate --> Read["fs.readFileSync(file, { encoding: 'utf-8' })"]
Read --> Ok{"读取成功?"}
Ok --> |是| Return["返回文本内容"]
Ok --> |否| Throw["抛出异常"]
```

图表来源
- [services.js](file://public/preload/services.js#L7-L9)

章节来源
- [services.js](file://public/preload/services.js#L7-L9)

### 2) writeTextFile：写入文本到下载目录
- 设计要点
  - 自动拼接下载目录与时间戳.txt
  - UTF-8 编码写入
- 调用流程
  - 渲染进程传入文本
  - 预加载脚本计算目标路径
  - 同步写入
  - 返回文件路径
- 错误处理
  - 任何写入异常向上抛出
  - 调用方可捕获并提示用户
- 性能建议
  - 控制单次写入大小
  - 大文本建议分块或异步策略

```mermaid
flowchart TD
Start(["调用 writeTextFile"]) --> BuildPath["拼接下载目录 + 时间戳 + .txt"]
BuildPath --> Write["fs.writeFileSync(path, text, { encoding: 'utf-8' })"]
Write --> Ok{"写入成功?"}
Ok --> |是| Return["返回文件路径"]
Ok --> |否| Throw["抛出异常"]
```

图表来源
- [services.js](file://public/preload/services.js#L11-L15)

章节来源
- [services.js](file://public/preload/services.js#L11-L15)

### 3) writeImageFile：写入 base64 图片到下载目录
- 设计要点
  - 严格解析 data URI 前缀，提取 MIME 类型以确定扩展名
  - 仅当前缀匹配时才写入，否则返回 undefined
  - 使用 base64 编码写入
- 调用流程
  - 渲染进程传入 base64Url
  - 预加载脚本正则匹配 data URI 前缀
  - 匹配失败返回 undefined
  - 匹配成功提取扩展名，拼接下载目录 + 时间戳 + 扩展名
  - 去掉前缀，按 base64 写入
  - 返回文件路径
- 错误处理
  - 写入异常向上抛出
  - 输入格式不合法直接返回 undefined
- 性能建议
  - base64 字符串较大时注意内存占用
  - 大图建议压缩或分块处理

```mermaid
flowchart TD
Start(["调用 writeImageFile"]) --> Match["正则匹配 data:image/xxx;base64,"]
Match --> |不匹配| ReturnUndef["返回 undefined"]
Match --> |匹配| BuildPath["拼接下载目录 + 时间戳 + 扩展名"]
BuildPath --> Strip["去掉 data URI 前缀，得到 base64 字符串"]
Strip --> Write["fs.writeFileSync(path, base64Body, { encoding: 'base64' })"]
Write --> Ok{"写入成功?"}
Ok --> |是| Return["返回文件路径"]
Ok --> |否| Throw["抛出异常"]
```

图表来源
- [services.js](file://public/preload/services.js#L17-L23)

章节来源
- [services.js](file://public/preload/services.js#L17-L23)

## 依赖分析
- 预加载脚本依赖
  - Node 内置模块：fs、path
  - 通过 window.services 暴露给渲染进程
- 插件配置依赖
  - public/plugin.json 指定 preload 脚本路径
- 渲染进程依赖
  - 通过 window.services 调用预加载暴露的方法
  - 通过 window.utools 获取下载目录（由宿主环境提供）

```mermaid
graph LR
FS["Node fs"] --> SJS["services.js"]
PATH["Node path"] --> SJS
SJS --> WS["window.services"]
WS --> RENDERER["渲染进程组件"]
UTOOLS["window.utools"] --> SJS
```

图表来源
- [services.js](file://public/preload/services.js#L1-L25)
- [plugin.json](file://public/plugin.json#L1-L10)

章节来源
- [services.js](file://public/preload/services.js#L1-L25)
- [plugin.json](file://public/plugin.json#L1-L10)

## 性能考虑
- 同步阻塞
  - 三个方法均为同步实现，不适合大文件或频繁调用
  - 建议在后台线程或异步策略中谨慎使用
- 编码与内存
  - UTF-8 读取与 base64 写入均涉及字符串处理
  - 大文本或大图片可能导致内存峰值升高
- I/O 路径
  - 写入下载目录需具备写权限
  - 路径拼接与文件名冲突需由调用方规避（时间戳已内置）

## 故障排查指南
- 常见问题与定位
  - 读取失败：检查文件路径是否存在、权限是否足够
  - 写入失败：检查下载目录权限、磁盘空间、文件名冲突
  - base64 格式错误：确认 data URI 前缀是否完整
- 建议的错误处理策略
  - 在渲染进程中使用 try/catch 包裹调用
  - 对返回值进行判空（writeImageFile 可能返回 undefined）
  - 对异常进行用户友好的提示与日志记录
- 最佳实践
  - 读取小文件或受控资源
  - 大文件优先考虑异步策略或分块处理
  - base64 写入前进行长度与格式校验

章节来源
- [services.js](file://public/preload/services.js#L7-L23)

## 结论
预加载服务 API 通过 window.services 为渲染进程提供了有限但关键的 Node.js 文件读写能力。readFile、writeTextFile、writeImageFile 三个方法分别覆盖了文本读取、文本写入与图片写入场景。它们在同步阻塞、编码约束与输入格式校验方面有明确的行为边界，调用方需在渲染进程中做好错误处理与性能控制。这些 API 的存在使得在 uTools 插件环境中实现文件落盘与基础 I/O 成为可能，同时通过预加载注入的方式维持了安全边界。

## 附录
- 安全边界说明
  - window.services 是预加载脚本注入的受限能力，仅暴露必要 API
  - 渲染进程无法直接访问 Node.js 全部能力，避免了越权风险
- 为什么必须在预加载脚本中执行
  - Electron 的安全模型默认隔离渲染进程与 Node.js
  - 预加载脚本在安全上下文中运行，可安全地注入受控 API
- 调用示例（路径引用）
  - 读取文件：参见 [services.js](file://public/preload/services.js#L7-L9)
  - 写入文本：参见 [services.js](file://public/preload/services.js#L11-L15)
  - 写入图片（base64）：参见 [services.js](file://public/preload/services.js#L17-L23)