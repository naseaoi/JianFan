import type { OpenCCDirection } from './openCCMessages';

export async function loadOpenCCConverter(direction: OpenCCDirection): Promise<(text: string) => string> {
  if (direction === 'cn2tw') {
    const { Converter } = await import('opencc-js/cn2t');
    return Converter({ from: 'cn', to: 'tw' });
  }
  const { Converter } = await import('opencc-js/t2cn');
  const convert = Converter({ from: 'tw', to: 'cn' });
  // 词库会把“么”转成“幺”，原文已有的简体“什么”会因此变成“什幺”。
  return (text) =>
    text
      .split('么')
      .map((part) => convert(part))
      .join('么');
}
