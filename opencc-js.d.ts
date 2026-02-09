declare module 'opencc-js' {
  export const OpenCC: {
    Converter: (options: { from: string; to: string }) => (text: string) => string;
  };

  const defaultExport: {
    OpenCC?: {
      Converter: (options: { from: string; to: string }) => (text: string) => string;
    };
    Converter?: (options: { from: string; to: string }) => (text: string) => string;
  };

  export default defaultExport;
}

declare module 'opencc-js/cn2t' {
  export const Converter: (options: { from: string; to: string }) => (text: string) => string;
}

declare module 'opencc-js/t2cn' {
  export const Converter: (options: { from: string; to: string }) => (text: string) => string;
}
