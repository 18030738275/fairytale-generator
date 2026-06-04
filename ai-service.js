const API_BASE = 'https://api.siliconflow.cn/v1';

const STORY_SPLIT_PROMPT = `你是一个专业的绘本编辑。请将以下童话故事拆分为适合做绘本的多个场景。

要求：
1. 根据故事节奏自然分页，通常 5-12 页
2. 每页文字控制在 1-3 句话，适合儿童阅读
3. 每页配一个英文场景描述，用于 AI 生成插画
4. 场景描述要包含：角色、场景环境、动作、氛围
5. 第一页作为封面，文字用故事标题

请严格按以下 JSON 格式返回，不要包含任何其他文字：
[
  {
    "scene_text": "中文故事文字",
    "scene_description": "English description for illustration, include characters, setting, action, mood"
  }
]`;

const IMAGE_STYLE = '童话绘本插画风格，高质量，精致细节，适合儿童阅读';

async function callTextModel(apiKey, storyText) {
  const response = await fetch(`${API_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'deepseek-ai/DeepSeek-V3',
      messages: [
        { role: 'system', content: STORY_SPLIT_PROMPT },
        { role: 'user', content: storyText }
      ],
      temperature: 0.7,
      max_tokens: 4096
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 401) throw new Error('API Key 无效，请检查后重试');
    if (response.status === 402) throw new Error('账户余额不足，请充值后重试');
    throw new Error(`文本分析失败：${error.message || response.statusText}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;

  // Extract JSON from response (handle markdown code blocks)
  const jsonMatch = content.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('AI 返回格式异常，请重试');

  return JSON.parse(jsonMatch[0]);
}

async function generateImage(apiKey, sceneDescription, stylePrompt = '', retryCount = 0) {
  const MAX_RETRIES = 3;
  const RETRY_DELAY = 15000; // 15 seconds on rate limit

  const fullPrompt = stylePrompt
    ? `${IMAGE_STYLE}，${stylePrompt}，${sceneDescription}`
    : `${IMAGE_STYLE}，${sceneDescription}`;

  const response = await fetch(`${API_BASE}/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'Kwai-Kolors/Kolors',
      prompt: fullPrompt,
      image_size: '1024x1024'
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));

    // Rate limit - retry with delay
    if (response.status === 429 && retryCount < MAX_RETRIES) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      return generateImage(apiKey, sceneDescription, stylePrompt, retryCount + 1);
    }

    if (response.status === 401) throw new Error('API Key 无效，请检查后重试');
    if (response.status === 402) throw new Error('账户余额不足，请充值后重试');
    throw new Error(`图片生成失败：${error.message || response.statusText}`);
  }

  const data = await response.json();
  return data.images[0].url;
}

async function testApiKey(apiKey) {
  try {
    const response = await fetch(`${API_BASE}/models`, {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    return response.ok;
  } catch {
    return false;
  }
}
