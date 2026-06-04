# 技术架构文档

> 项目：童话绘本生成器
> 开发工具：Claude CLI
> 状态：✅ 已确认

## 一、技术栈

| 层级 | 技术选择 | 选择理由 |
|------|----------|----------|
| 页面框架 | Vue 3 (CDN) | 有多步骤状态切换，Vue 响应式更方便 |
| UI 样式 | Tailwind CSS (CDN) | 快速美化，无需手写 CSS |
| 数据存储 | localStorage | 只存 API Key，数据量极小 |
| PPT 生成 | pptxgenjs | 前端生成 .pptx 文件，成熟可靠 |
| 图标 | Lucide (CDN) | 轻量图标库 |

## 二、项目结构

```
fairy-tale-generator/
├── index.html          # 主页面
├── style.css           # 少量自定义样式
├── app.js              # 主逻辑
├── ai-service.js       # API 调用封装
└── ppt-generator.js    # PPT 生成逻辑
```

## 三、API 调用

### 硅基流动 API

- **文本分析（故事分页）**：调用硅基流动的文本模型（DeepSeek-V3），将故事拆分为场景
- **图片生成（插画）**：调用硅基流动的 FLUX.1 模型，生成水彩手绘风插画

### 调用流程

```
用户点击「生成绘本」
  → 调用文本模型，传入故事原文，返回 JSON 格式的分页结果
  → 逐页调用图片模型，传入场景描述 + 风格提示词
  → 每完成一张，更新进度条
  → 全部完成后，进入预览模式
```

### 关键提示词设计

**故事分页提示词**：
```
请将以下童话故事拆分为多个场景，每个场景包含：
1. scene_text：该页显示的故事文字（1-3句话）
2. scene_description：用于生成插画的英文场景描述（包含人物、场景、动作、氛围）

返回 JSON 数组格式。
```

**图片生成提示词模板**：
```
watercolor hand-drawn fairy tale illustration, {scene_description}, 
soft pastel colors, gentle brushstrokes, children's book style, 
warm and dreamy atmosphere, high quality
```

## 四、数据结构

```json
// 分页结果
[
  {
    "page": 1,
    "scene_text": "很久很久以前，在一片茂密的森林里，住着一只可爱的小兔子。",
    "scene_description": "A cute little rabbit living in a dense forest, watercolor style",
    "image_url": "生成后填入"
  }
]

// localStorage
{
  "fairy-tale-api-key": "sk-xxxxx"
}
```

## 五、开发注意事项

- 所有库通过 CDN 引入，不使用 npm/node
- 纯前端项目，本地打开 index.html 即可使用
- API Key 严禁硬编码，必须通过设置弹窗输入
- 图片生成是异步串行（一张一张生成），需要更新进度
- 错误处理：Key 无效、余额不足、网络错误都要有中文提示

## 六、CDN 引入

```html
<script src="https://unpkg.com/vue@3/dist/vue.global.js"></script>
<script src="https://cdn.tailwindcss.com"></script>
<script src="https://unpkg.com/lucide@latest"></script>
<script src="https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js"></script>
```
