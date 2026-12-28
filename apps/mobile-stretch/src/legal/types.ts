export type LegalPage = {
  sections: readonly {
    /** Paragraphs, and lists of short points. */
    blocks: readonly (readonly string[] | string)[];
    title: string;
  }[];
  title: string;
  updated: string;
};
