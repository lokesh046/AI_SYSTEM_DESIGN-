export interface DocMeta {
  slug: string;
  filePath: string;
  title: string;
  sectionId: string;
  sectionTitle: string;
  words: number;
  readingMinutes: number;
}

export interface Section {
  id: string;
  title: string;
  items: DocMeta[];
}

export interface Manifest {
  stats: {
    totalDocs: number;
    totalChapters: number;
    totalWords: number;
  };
  sections: Section[];
  docs: DocMeta[];
}

export interface SearchEntry {
  slug: string;
  filePath: string;
  title: string;
  sectionTitle: string;
  text: string;
}

export interface TocHeading {
  id: string;
  text: string;
  level: number;
}
