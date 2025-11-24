# SN工具合集

## Password Token Vault

**安全地将密码加密为一次性令牌，仅凭主密钥可还原**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)[![Vue 3](https://img.shields.io/badge/Vue-3-4FC08D?logo=vue.js)](https://vuejs.org/)

一个纯前端、无服务器的密码保护工具。输入你的敏感密码和主密钥，生成一个加密令牌（Token）；后续只需该令牌 + 主密钥，即可安全还原原始密码。

> ✅ **完全运行在浏览器中**
> ✅ **不上传任何数据到服务器**
> ✅ **使用 AES-GCM + PBKDF2 强加密**

## 🌟 功能亮点

- 🔒 **端到端加密**：所有加密/解密在浏览器完成，数据永不离开你的设备
- 🪪 **令牌化密码**：将密码转换为 Base64 令牌，便于安全存储或传输
- 🎨 **GitHub 风格 UI**：深色主题、响应式、用户体验友好
- 📋 **一键复制/清空**：操作便捷
- 🛡️ **动态密钥派生**：每次加密使用随机 Salt 和 IV，防彩虹表攻击

## 🚀 快速开始

### 在线体验

👉 https://your-username.github.io/password-token-vault
（替换为你的实际部署链接）

### 本地运行

```
BASH# 克隆仓库
git clone https://github.com/your-username/password-token-vault.git
cd password-token-vault

# 使用任意静态服务器（如 Vite、Live Server、Python 等）
npx serve -s
# 或
python3 -m http.server 8080
```

然后访问 `http://localhost:8080`

> 💡 本项目为纯静态 Vue 单文件应用，无需构建即可运行（支持现代浏览器）。

------

## 🔑 使用流程

### 1. 生成令牌

1. 输入 **主密钥（Master Key）** —— 用于加密/解密的密钥（务必牢记！）
2. 输入 **要保护的密码（Secret Password）**
3. 点击 **“生成令牌”**
4. 复制生成的 **令牌（Token）** 并安全保存

### 2. 解码令牌

1. 粘贴 **令牌**
2. 输入 **相同的主密钥**
3. 点击 **“解码令牌”**
4. 查看还原出的原始密码

> ⚠️ **警告**：若主密钥丢失，**无法恢复密码**！令牌本身不含密钥。

------

## 🔐 安全设计

|     组件     |                  说明                  |
| :----------: | :------------------------------------: |
| **加密算法** |    AES-256-GCM（认证加密，防篡改）     |
| **密钥派生** |   PBKDF2-HMAC-SHA256，150,000 次迭代   |
| **随机因子** | 每次加密生成 16 字节 Salt + 12 字节 IV |
| **令牌结构** |    `Base64(salt | iv | ciphertext)`    |
| **密钥来源** |  仅来自用户输入，**不硬编码、不存储**  |

> ✅ 符合 [OWASP 加密存储指南](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)

------

## 🧩 技术栈

- **框架**：Vue 3 (Composition API + `<script setup>`)
- **加密 API**：Web Crypto API (`window.crypto.subtle`)
- **样式**：原生 CSS，GitHub Dark 主题
- **部署**：静态站点（支持 GitHub Pages、Vercel、Netlify 等）

------

## 📄 示例

**输入：**

- 主密钥：`MyStrongMasterKey!`
- 密码：`P@ssw0rd123!`

**生成令牌（示例）：**

```
TEXT



rK3m9XyZqL8nVb2cP0oIuYtR4eW7aS5dF6gH1jK3lM9nB2vC4xZ8aQ1wE3rT5yU7iO9p
```

**解码后：**

```
TEXT



P@ssw0rd123!
```

------

## ⚠️ 安全警告

- **本工具仅用于前端临时加密**，不替代密码管理器（如 Bitwarden、1Password）
- **不要用于高敏感场景**（如银行密码、主账户凭证）
- **主密钥必须强且保密**，建议使用密码管理器保存
- **令牌可被暴力破解**（若主密钥弱），请使用高强度主密钥

------

## 🤝 贡献指南

欢迎提交 Issue 或 PR！

1. Fork 本仓库
2. 创建你的特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交你的更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

请确保代码风格一致，UI 保持 GitHub 风格。

------

## 📜 许可证

本项目采用 [MIT License](LICENSE) 开源。

```
TEXTMIT License

Copyright (c) 2025 Your Name

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:
...
```

------

## 🙏 致谢

- [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API)
- [Vue.js](https://vuejs.org/)
- [GitHub Primer](https://primer.style/)（UI 灵感）

------

> 💡 **提示**：将此 `README.md` 放在项目根目录，配合 `App.vue` 即可发布为开源项目！