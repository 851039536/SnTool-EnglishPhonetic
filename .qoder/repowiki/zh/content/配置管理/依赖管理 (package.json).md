# 依赖管理（package.json）

<cite>
**本文引用的文件**
- [package.json](file://package.json)
- [vite.config.js](file://vite.config.js)
- [index.html](file://index.html)
- [src/main.js](file://src/main.js)
- [jsconfig.json](file://jsconfig.json)
- [src/App.vue](file://src/App.vue)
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
本文件围绕 SnToolCollection 的 package.json 展开，系统性解析其依赖管理策略与运行机制，重点包括：
- 区分 dependencies 与 devDependencies 的职责边界与选择原则
- 解释 type: "module" 如何启用 ES Module 语法，使 import/export 正常工作
- 说明 scripts 中 dev 与 build 脚本如何与 Vite 集成，分别用于开发与生产构建
- 分析版本号语义化控制（如 ^4.2.0）对升级策略的影响
- 提供最佳实践：如何安全引入新的 UI 组件库、集成 AI 服务 SDK、更新过时依赖而不破坏功能
- 说明 utools-api-types 的作用：为 window.utools 提供 TypeScript 类型定义，提升开发体验

## 项目结构
从 package.json 可见，项目采用最小化依赖策略：
- 运行时依赖（dependencies）：crypto-js、highlight.js、vue
- 开发依赖（devDependencies）：@vitejs/plugin-vue、unocss、utools-api-types、vite
- 构建配置：vite.config.js 使用 @vitejs/plugin-vue 与 UnoCSS 插件
- 启动入口：index.html 以模块脚本加载 src/main.js，main.js 通过 ES Module 引入 Vue 应用

```mermaid
graph TB
A["package.json<br/>type: module<br/>scripts: dev/build"] --> B["vite.config.js<br/>plugins: @vitejs/plugin-vue, unocss"]
A --> C["dependencies<br/>crypto-js / highlight.js / vue"]
A --> D["devDependencies<br/>@vitejs/plugin-vue / unocss / utools-api-types / vite"]
E["index.html<br/>type=module"] --> F["src/main.js<br/>ES Module 入口"]
F --> G["src/App.vue<br/>Vue 应用根组件"]
C --> G
B --> E
```

图表来源
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)
- [index.html](file://index.html#L1-L11)
- [src/main.js](file://src/main.js#L1-L6)

章节来源
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)
- [index.html](file://index.html#L1-L11)
- [src/main.js](file://src/main.js#L1-L6)

## 核心组件
- 运行时依赖（dependencies）
  - crypto-js：提供 AES-GCM 等加密能力，满足项目前端加密需求
  - highlight.js：提供代码高亮渲染，改善界面展示
  - vue：核心框架，支撑 Composition API 与单文件组件
- 开发依赖（devDependencies）
  - @vitejs/plugin-vue：让 Vite 支持 Vue SFC 编译
  - unocss：原子化 CSS 工具，提供轻量样式方案
  - utools-api-types：为 window.utools 提供 TS 类型定义，增强开发体验
  - vite：开发服务器与打包工具
- 构建与运行脚本
  - dev：启动 Vite 开发服务器
  - build：执行 Vite 生产构建
- ES Module 与入口
  - type: "module" 与 index.html 的 type="module" 配合，使项目可使用 import/export
  - src/main.js 通过 ES Module 引入 Vue 应用并挂载

章节来源
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)
- [index.html](file://index.html#L1-L11)
- [src/main.js](file://src/main.js#L1-L6)

## 架构总览
下图展示了从依赖声明到运行时加载的关键路径，以及开发构建链路：

```mermaid
sequenceDiagram
participant Dev as "开发者"
participant NPM as "npm/yarn/pnpm"
participant Vite as "Vite"
participant HTML as "index.html"
participant JS as "src/main.js"
participant App as "src/App.vue"
participant Vue as "Vue 运行时"
participant Plugins as "@vitejs/plugin-vue / unocss"
Dev->>NPM : 执行 npm run dev / npm run build
NPM->>Vite : 调用 scripts 中的 dev/build
Vite->>Plugins : 初始化插件Vue、UnoCSS
Vite->>HTML : 通过开发服务器提供页面
HTML->>JS : type="module" 加载入口脚本
JS->>Vue : createApp(App).mount("#app")
Vue->>App : 渲染根组件
Note over Vue,App : 运行时依赖dependencies随应用加载
```

图表来源
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)
- [index.html](file://index.html#L1-L11)
- [src/main.js](file://src/main.js#L1-L6)

## 详细组件分析

### 依赖分类与职责边界
- dependencies（运行时必需）
  - crypto-js：用于 AES-GCM 等加密算法，确保前端加密逻辑可用
  - highlight.js：用于代码高亮渲染，改善用户界面
  - vue：Vue 3 核心框架，承载应用逻辑与组件体系
- devDependencies（开发与构建）
  - @vitejs/plugin-vue：使 Vite 能正确编译 Vue 单文件组件
  - unocss：提供原子化 CSS，减少样式体积与复杂度
  - utools-api-types：为 window.utools 提供类型定义，提升开发体验
  - vite：开发服务器与打包工具

章节来源
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)

### ES Module 与入口加载
- type: "module" 与 index.html 的 type="module" 配合，使浏览器以 ES Module 方式加载脚本
- src/main.js 通过 ES Module 引入 Vue 应用并挂载到 DOM
- 这种方式与 Vite 的开发服务器无缝衔接，支持热更新与按需加载

```mermaid
flowchart TD
Start(["页面加载"]) --> CheckModule["检查 type='module'"]
CheckModule --> |是| LoadEntry["加载 src/main.js"]
LoadEntry --> ImportVue["ES Module 引入 Vue 应用"]
ImportVue --> MountApp["createApp(...).mount('#app')"]
MountApp --> Render["渲染根组件 App.vue"]
CheckModule --> |否| Fallback["回退到传统脚本加载不推荐"]
```

图表来源
- [index.html](file://index.html#L1-L11)
- [src/main.js](file://src/main.js#L1-L6)

章节来源
- [index.html](file://index.html#L1-L11)
- [src/main.js](file://src/main.js#L1-L6)

### Vite 集成与脚本工作流
- scripts.dev：调用 vite 启动开发服务器，结合 @vitejs/plugin-vue 实现 Vue 组件热更新
- scripts.build：调用 vite build 执行生产构建，结合 unocss 产出优化后的静态资源
- vite.config.js 显式注册 Vue 插件与 UnoCSS 插件，并设置基础路径

```mermaid
sequenceDiagram
participant Dev as "开发者"
participant Scripts as "package.json scripts"
participant Vite as "Vite"
participant Config as "vite.config.js"
participant Plugin as "@vitejs/plugin-vue"
participant Uno as "unocss"
Dev->>Scripts : npm run dev
Scripts->>Vite : 启动开发服务器
Vite->>Config : 读取配置
Config->>Plugin : 注册 Vue 插件
Config->>Uno : 注册 UnoCSS 插件
Vite-->>Dev : 提供热更新与调试
Dev->>Scripts : npm run build
Scripts->>Vite : 执行生产构建
Vite->>Plugin : 编译 Vue 组件
Vite->>Uno : 产出原子化 CSS
Vite-->>Dev : 输出 dist 目录
```

图表来源
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)

章节来源
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)

### 版本号与语义化控制
- ^4.2.0：允许向后兼容的小版本与补丁版本升级，但禁止破坏性主版本升级
- ^11.11.1、^3.5.13、^66.5.4、^5.2.1、^6.0.11 等均遵循相同规则
- 升级建议
  - 小版本升级：通常安全，建议定期更新
  - 补丁版本：修复问题优先，建议及时跟进
  - 主版本升级：可能引入破坏性变更，需先阅读变更日志并进行充分测试

章节来源
- [package.json](file://package.json#L1-L19)

### utools-api-types 的作用与类型增强
- utools-api-types 为 window.utools 提供 TypeScript 类型定义，避免在使用 utools API 时出现类型错误
- jsconfig.json 的 compilerOptions.types 中包含 utools-api-types，确保 IDE 能识别 window.utools 的类型
- src/App.vue 中直接使用 window.utools.onPluginEnter/onPluginOut，类型定义有助于开发体验与错误预防

章节来源
- [jsconfig.json](file://jsconfig.json#L1-L13)
- [src/App.vue](file://src/App.vue#L1-L38)

## 依赖关系分析
- 运行时依赖与构建链路
  - dependencies 由应用在浏览器中加载，与运行时行为直接相关
  - devDependencies 仅参与构建与开发阶段，不影响最终产物
- 插件与配置耦合
  - @vitejs/plugin-vue 与 vite.config.js 的集成，确保 Vue 组件正确编译
  - unocss 与 Vite 的组合，提供原子化 CSS 能力
- 入口与模块化
  - index.html 的 type="module" 与 src/main.js 的 ES Module 导入，共同构成应用启动链路

```mermaid
graph LR
subgraph "运行时"
VueDep["vue"] --> App["src/App.vue"]
Crypto["crypto-js"] --> App
HL["highlight.js"] --> App
end
subgraph "开发构建"
Vite["vite"] --> Config["vite.config.js"]
VuePlugin["@vitejs/plugin-vue"] --> Config
Uno["unocss"] --> Config
Types["utools-api-types"] --> IDE["IDE 类型检查"]
end
HTML["index.html"] --> Main["src/main.js"]
Main --> App
```

图表来源
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)
- [index.html](file://index.html#L1-L11)
- [src/main.js](file://src/main.js#L1-L6)
- [jsconfig.json](file://jsconfig.json#L1-L13)

章节来源
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)
- [index.html](file://index.html#L1-L11)
- [src/main.js](file://src/main.js#L1-L6)
- [jsconfig.json](file://jsconfig.json#L1-L13)

## 性能考量
- 依赖精简：仅保留运行时必需的依赖，降低包体与安装时间
- 原子化样式：unocss 通过按需生成 CSS，减少冗余样式
- 构建优化：Vite 的快速冷启动与热更新，提升开发效率
- 版本策略：使用插入符版本范围，平衡稳定性与新特性获取

## 故障排查指南
- 开发服务器无法启动
  - 检查 scripts.dev 是否正确指向 vite
  - 确认 vite.config.js 中插件已正确注册
- Vue 组件无法编译
  - 确认 @vitejs/plugin-vue 已安装并在 vite.config.js 中启用
- 类型错误（window.utools）
  - 确认 utools-api-types 已安装并出现在 jsconfig.json 的 types 列表中
- 生产构建异常
  - 检查 vite.config.js 的基础路径与插件配置是否与生产环境匹配

章节来源
- [package.json](file://package.json#L1-L19)
- [vite.config.js](file://vite.config.js#L1-L12)
- [jsconfig.json](file://jsconfig.json#L1-L13)

## 结论
本项目通过清晰的依赖分类与简洁的构建链路，实现了前端加密工具的高效开发与交付。运行时依赖聚焦于核心功能（加密、高亮、框架），开发依赖专注于构建与类型支持。ES Module 与 Vite 的结合提供了良好的开发体验，版本控制策略则兼顾了稳定性与演进速度。遵循本文的最佳实践，可在不破坏现有功能的前提下安全引入新能力。

## 附录

### 最佳实践清单
- 新增 UI 组件库
  - 评估是否为运行时必需；如非必需，优先考虑按需引入或在开发阶段使用
  - 确保与现有样式体系（如 UnoCSS）兼容，避免冲突
- 集成 AI 服务 SDK
  - 仅在需要时引入，避免污染运行时包体
  - 对外暴露的接口应做容错与降级处理
- 更新过时依赖
  - 先更新小版本与补丁版本，观察 CI 与本地测试结果
  - 主版本升级前，先阅读变更日志并制定回归测试计划
- 类型与开发体验
  - 保持 utools-api-types 等类型包同步更新
  - 在 jsconfig.json 中维护 types 列表，确保 IDE 类型提示准确