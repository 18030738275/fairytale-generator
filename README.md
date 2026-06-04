# 童话绘本生成器

输入一段童话故事，AI 自动生成绘本插画，支持下载为 PPT。

## 功能特性

- **AI 场景拆分**：自动将故事拆分为 5-12 个绘本场景
- **4种插画风格**：水彩童话、卡通可爱、中国风、蜡笔涂鸦
- **封面定制**：自定义标题、副标题、作者名
- **历史记录**：保存生成记录，随时回看（最多 20 条）
- **一键下载**：导出为 PPTX 格式，方便打印或演示
- **限速保护**：API 限速时自动重试，避免生成失败

## 技术栈

- **前端**：Vue 3 + Tailwind CSS
- **AI 服务**：硅基流动（SiliconFlow）
  - 文本分析：DeepSeek-V3
  - 图片生成：Kwai-Kolors/Kolors
- **PPT 生成**：PptxGenJS
- **存储**：IndexedDB（图片）+ localStorage（元数据）

## 使用方法

1. 克隆项目

```bash
git clone https://github.com/18030738275/fairytale-generator.git
cd fairytale-generator
```

2. 启动本地服务

```bash
python3 -m http.server 8080
```

3. 打开浏览器访问 `http://localhost:8080`

4. 点击右上角设置图标，输入硅基流动 API Key
   - 前往 [硅基流动官网](https://cloud.siliconflow.cn) 注册账号
   - 在控制台创建 API Key，新用户有免费额度

5. 输入童话故事，选择插画风格，点击「生成绘本」

6. 生成完成后可预览翻页，点击「下载 PPT」导出

## 项目结构

```
fairytale-generator/
├── index.html          # 主页面
├── style.css           # 手绘童话风格样式
├── app.js              # Vue 应用逻辑
├── ai-service.js       # AI API 调用
├── ppt-generator.js    # PPT 生成
├── storage-service.js  # IndexedDB 存储
├── PRDS/               # 产品需求文档
└── docs/               # 设计文档
```

## 界面预览

- 手绘童话风格 UI 设计
- 纸张纹理背景 + 手绘边框
- 标题使用手写字体

## 注意事项

- API Key 请妥善保管，不要提交到公开仓库
- 每张图片生成约需 10-15 秒，请耐心等待
- 历史记录存储在浏览器本地，清除浏览器数据会丢失

## License

MIT
