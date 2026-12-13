import { useMemo, useRef, useState } from 'react';
import { mergeValidations } from '../utils/analyzeData';
import { splitYears } from '../utils/years';
import type { ImportResult } from '../types/transport';

export type Upload = { id: number; name: string; result?: ImportResult; error?: string };

export function useTransportData() {
  const [files, setFiles] = useState<Upload[]>([]);
  const nextId = useRef(0);

  const addFiles = async (input: FileList | File[]) => {
    const batch = Array.from(input, (file) => ({ file, id: ++nextId.current, name: file.name }));
    setFiles((prev) => prev.concat(batch.map(({ name, id }) => ({ name, id }))));
    for (const { file, id } of batch) {
      let update: Partial<Upload>;
      try {
        const { parseExcelFile } = await import('../utils/excelParser');
        update = { result: await parseExcelFile(file) };
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        update = {
          error: /^(Tria |No |El |Falten )/.test(message)
            ? message
            : 'No hem pogut obrir el fitxer. Torna’l a descarregar en format Excel.',
        };
      }
      setFiles((prev) => prev.map((item) => (item.id === id ? { ...item, ...update } : item)));
    }
  };

  const merged = useMemo(
    () => mergeValidations(files.map((item) => item.result?.entries ?? [])),
    [files]
  );
  const years = useMemo(() => splitYears(merged.entries), [merged.entries]);

  return {
    files,
    addFiles,
    ...merged,
    years,
    busy: files.some((item) => !item.result && !item.error),
    remove: (id: number) => setFiles((prev) => prev.filter((item) => item.id !== id)),
    clear: () => setFiles([]),
  };
}
