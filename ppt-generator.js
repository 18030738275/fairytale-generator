async function generatePPT(pages) {
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'CUSTOM', width: 10, height: 14 });
  pptx.layout = 'CUSTOM';

  // Cover page
  const coverSlide = pptx.addSlide();
  coverSlide.background = { color: 'FFF8F0' };

  if (pages.length > 0 && pages[0].imageData) {
    coverSlide.addImage({
      data: pages[0].imageData,
      x: 0.5, y: 0.5, w: 9, h: 7.5,
      rounding: true
    });
  }

  // Cover title
  const coverTitle = pages[0]?.scene_text || '童话绘本';
  coverSlide.addText(coverTitle, {
    x: 0.5, y: 8.2, w: 9, h: 1.5,
    fontSize: 32, bold: true, color: 'FF8C42',
    align: 'center', fontFace: 'Microsoft YaHei'
  });

  // Cover subtitle (if exists)
  if (pages[0]?.coverSubtitle) {
    coverSlide.addText(pages[0].coverSubtitle, {
      x: 0.5, y: 9.5, w: 9, h: 0.8,
      fontSize: 18, color: '5A3E2B',
      align: 'center', fontFace: 'Microsoft YaHei'
    });
  }

  // Cover author (if exists)
  if (pages[0]?.coverAuthor) {
    coverSlide.addText(pages[0].coverAuthor, {
      x: 0.5, y: 10.5, w: 9, h: 0.8,
      fontSize: 14, color: '999999',
      align: 'center', fontFace: 'Microsoft YaHei'
    });
  }

  // Content pages
  for (let i = 1; i < pages.length; i++) {
    const page = pages[i];
    const slide = pptx.addSlide();
    slide.background = { color: 'FFF8F0' };

    // Image (60% of slide)
    if (page.imageData) {
      slide.addImage({
        data: page.imageData,
        x: 0.3, y: 0.3, w: 9.4, h: 7.5,
        rounding: true
      });
    }

    // Divider line
    slide.addShape(pptx.ShapeType.rect, {
      x: 1, y: 8.2, w: 8, h: 0.02,
      fill: { color: 'FFD4B8' }
    });

    // Text (40% of slide)
    slide.addText(page.scene_text, {
      x: 0.8, y: 8.5, w: 8.4, h: 4.5,
      fontSize: 22, color: '5A3E2B',
      align: 'center', valign: 'middle',
      fontFace: 'Microsoft YaHei',
      lineSpacing: 36
    });

    // Page number
    slide.addText(`${i + 1}`, {
      x: 4.5, y: 13.3, w: 1, h: 0.5,
      fontSize: 12, color: 'CCA',
      align: 'center'
    });
  }

  return pptx.writeFile({ fileName: '童话绘本.pptx' });
}

// Convert image URL to base64 for PPT embedding
async function imageUrlToBase64(url) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
