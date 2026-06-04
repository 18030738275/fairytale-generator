const { createApp, ref, computed, onMounted, nextTick } = Vue;

const app = createApp({
  setup() {
    // State
    const currentView = ref('edit'); // edit | generating | preview
    const storyText = ref('');
    const apiKey = ref('');
    const showSettings = ref(false);
    const showKey = ref(false);
    const keyInput = ref('');
    const keyTestStatus = ref(''); // '' | 'testing' | 'success' | 'error'
    const pages = ref([]);
    const currentPage = ref(0);
    const generatingProgress = ref(0);
    const generatingTotal = ref(0);
    const generatingStatus = ref('');
    const errorMessage = ref('');
    const isGenerating = ref(false);

    // Style selector
    const selectedStyle = ref('watercolor');
    const imageStyles = [
      { id: 'watercolor', name: '水彩童话', icon: '🎨', prompt: '水彩手绘、柔和粉彩、梦幻氛围' },
      { id: 'cartoon', name: '卡通可爱', icon: '🧸', prompt: '扁平卡通、明亮色彩、圆润造型' },
      { id: 'chinese', name: '中国风', icon: '🏮', prompt: '水墨画风、淡雅色调、东方意境' },
      { id: 'crayon', name: '蜡笔涂鸦', icon: '🖍️', prompt: '蜡笔笔触、童稚风格、活泼色彩' }
    ];

    // History
    const showHistory = ref(false);
    const history = ref([]);

    // Cover editor
    const showCoverEditor = ref(false);
    const coverForm = ref({ title: '', subtitle: '', author: '' });

    // Toast
    const toast = ref({ show: false, message: '' });

    // Computed
    const charCount = computed(() => storyText.value.length);
    const canGenerate = computed(() => storyText.value.trim().length > 0 && apiKey.value.length > 0);
    const totalPages = computed(() => pages.value.length);
    const currentPageData = computed(() => pages.value[currentPage.value] || {});
    const progressPercent = computed(() => {
      if (generatingTotal.value === 0) return 0;
      return Math.round((generatingProgress.value / generatingTotal.value) * 100);
    });

    // Lifecycle
    onMounted(() => {
      const savedKey = localStorage.getItem('fairy-tale-api-key');
      if (savedKey) {
        apiKey.value = savedKey;
        keyInput.value = savedKey;
      } else {
        showSettings.value = true;
      }
      loadHistoryFromStorage();
    });

    // Toast helper
    function showToast(message) {
      toast.value = { show: true, message };
      setTimeout(() => {
        toast.value.show = false;
      }, 3000);
    }

    // Settings
    function openSettings() {
      keyInput.value = apiKey.value;
      keyTestStatus.value = '';
      showSettings.value = true;
    }

    function closeSettings() {
      showSettings.value = false;
    }

    async function saveKey() {
      if (!keyInput.value.trim()) {
        keyTestStatus.value = 'error';
        errorMessage.value = '请输入 API Key';
        return;
      }
      apiKey.value = keyInput.value.trim();
      localStorage.setItem('fairy-tale-api-key', apiKey.value);
      keyTestStatus.value = 'success';
      setTimeout(() => {
        showSettings.value = false;
      }, 800);
    }

    function clearKey() {
      keyInput.value = '';
      apiKey.value = '';
      localStorage.removeItem('fairy-tale-api-key');
      keyTestStatus.value = '';
    }

    async function testKey() {
      if (!keyInput.value.trim()) return;
      keyTestStatus.value = 'testing';
      const ok = await testApiKey(keyInput.value.trim());
      keyTestStatus.value = ok ? 'success' : 'error';
      if (!ok) errorMessage.value = '连接失败，请检查 Key 是否正确';
    }

    // Generate
    async function generatePPT_book() {
      if (!canGenerate.value || isGenerating.value) return;

      errorMessage.value = '';
      currentView.value = 'generating';
      isGenerating.value = true;
      generatingStatus.value = '正在分析故事，拆分场景...';
      generatingProgress.value = 0;

      try {
        // Step 1: Split story into scenes
        const scenes = await callTextModel(apiKey.value, storyText.value);
        generatingTotal.value = scenes.length;
        generatingStatus.value = `共 ${scenes.length} 页，开始生成插画...`;

        // Get selected style prompt
        const style = imageStyles.find(s => s.id === selectedStyle.value);

        // Step 2: Generate images for each scene (with delay to avoid rate limiting)
        const result = [];
        for (let i = 0; i < scenes.length; i++) {
          generatingProgress.value = i;
          generatingStatus.value = `正在生成第 ${i + 1}/${scenes.length} 张插画...`;

          // Add delay between requests to avoid IPM rate limiting
          if (i > 0) {
            await new Promise(resolve => setTimeout(resolve, 10000));
          }

          const imageUrl = await generateImage(apiKey.value, scenes[i].scene_description, style.prompt);
          const imageData = await imageUrlToBase64(imageUrl);

          result.push({
            scene_text: scenes[i].scene_text,
            scene_description: scenes[i].scene_description,
            image_url: imageUrl,
            imageData: imageData
          });
        }

        generatingProgress.value = scenes.length;
        pages.value = result;
        currentPage.value = 0;
        currentView.value = 'preview';

        // Save to history
        saveToHistory(result, style.name);

        showToast('绘本生成完成！');
      } catch (err) {
        errorMessage.value = err.message;
        currentView.value = 'edit';
      } finally {
        isGenerating.value = false;
      }
    }

    // Preview navigation
    function prevPage() {
      if (currentPage.value > 0) currentPage.value--;
    }

    function nextPage() {
      if (currentPage.value < totalPages.value - 1) currentPage.value++;
    }

    function backToEdit() {
      currentView.value = 'edit';
    }

    async function downloadPPT() {
      try {
        await generatePPT(pages.value);
        showToast('PPT 下载成功！');
      } catch (err) {
        errorMessage.value = '下载失败：' + err.message;
      }
    }

    // History functions
    async function loadHistoryFromStorage() {
      try {
        const saved = localStorage.getItem('fairy-tale-history');
        if (saved) {
          const parsed = JSON.parse(saved);
          // Clean up old format (with embedded images) - only keep metadata
          history.value = parsed.map(item => ({
            id: item.id,
            title: item.title,
            style: item.style,
            createdAt: item.createdAt,
            pageCount: item.pageCount,
            coverAuthor: item.coverAuthor || ''
          }));
          // Save cleaned metadata back
          localStorage.setItem('fairy-tale-history', JSON.stringify(history.value));
        }
      } catch (e) {
        history.value = [];
        // Clear corrupted data
        localStorage.removeItem('fairy-tale-history');
      }
    }

    async function saveToHistory(pagesData, styleName) {
      const title = storyText.value.substring(0, 20).replace(/\n/g, ' ') || '未命名故事';
      const id = Date.now().toString();

      // Save full data to IndexedDB
      const fullItem = {
        id: id,
        pages: pagesData
      };

      try {
        await saveHistoryItem(fullItem);
      } catch (e) {
        console.error('IndexedDB save failed:', e);
        showToast('存储空间不足，历史记录可能无法保存');
        return;
      }

      // Save metadata to localStorage (without images)
      const metaItem = {
        id: id,
        title: title,
        style: styleName,
        createdAt: new Date().toISOString(),
        pageCount: pagesData.length,
        coverAuthor: coverForm.value.author || ''
      };

      history.value.unshift(metaItem);

      // Keep only 20 items
      if (history.value.length > 20) {
        const removed = history.value.slice(20);
        history.value = history.value.slice(0, 20);
        // Clean up old items from IndexedDB
        for (const item of removed) {
          try {
            await deleteHistoryItem(item.id);
          } catch (e) {
            console.error('Cleanup failed:', e);
          }
        }
      }

      localStorage.setItem('fairy-tale-history', JSON.stringify(history.value));
    }

    async function loadHistory(item) {
      try {
        const fullItem = await getHistoryItem(item.id);
        if (fullItem && fullItem.pages) {
          pages.value = fullItem.pages;
          currentPage.value = 0;
          coverForm.value.author = item.coverAuthor || '';
          currentView.value = 'preview';
          showHistory.value = false;
          showToast('已加载历史绘本');
        } else {
          showToast('历史记录数据已丢失');
        }
      } catch (e) {
        showToast('加载失败，请重试');
      }
    }

    async function deleteHistory(id) {
      history.value = history.value.filter(item => item.id !== id);
      localStorage.setItem('fairy-tale-history', JSON.stringify(history.value));

      try {
        await deleteHistoryItem(id);
      } catch (e) {
        console.error('IndexedDB delete failed:', e);
      }

      showToast('已删除');
    }

    function formatDate(dateStr) {
      const date = new Date(dateStr);
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      return `${month}月${day}日 ${hours}:${minutes}`;
    }

    // Cover editor functions
    function openCoverEditor() {
      const currentPageText = pages.value[0]?.scene_text || '';
      coverForm.value = {
        title: currentPageText.substring(0, 30),
        subtitle: '',
        author: coverForm.value.author || ''
      };
      showCoverEditor.value = true;
    }

    function saveCover() {
      if (pages.value.length > 0) {
        pages.value[0].scene_text = coverForm.value.title;
        pages.value[0].coverAuthor = coverForm.value.author;
        pages.value[0].coverSubtitle = coverForm.value.subtitle;
      }
      showCoverEditor.value = false;
      showToast('封面已更新');
    }

    return {
      currentView, storyText, apiKey, showSettings, showKey, keyInput,
      keyTestStatus, pages, currentPage, generatingProgress, generatingTotal,
      generatingStatus, errorMessage, isGenerating,
      selectedStyle, imageStyles,
      showHistory, history,
      showCoverEditor, coverForm,
      toast,
      charCount, canGenerate, totalPages, currentPageData, progressPercent,
      openSettings, closeSettings, saveKey, clearKey, testKey,
      generatePPT_book, prevPage, nextPage, backToEdit, downloadPPT,
      showToast, loadHistory, deleteHistory, formatDate,
      openCoverEditor, saveCover
    };
  }
});

app.mount('#app');
