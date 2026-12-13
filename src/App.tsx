import { useState } from 'react';
import { Home } from './components/Home';
import { Story } from './components/Story';
import { YearPicker } from './components/YearPicker';
import type { Wrapped, YearData, Comparison } from './utils/years';
import { useTransportData } from './hooks/useTransportData';
import { demoYears } from './utils/demo';
import { campaignYear } from './utils/dates';
import './home.css';

type Run = { wrapped: Wrapped; demo: boolean; id: number };
type Selection = { years: YearData[]; previous?: Comparison; demo: boolean };

function App() {
  const data = useTransportData();
  const [story, setStory] = useState<Run | null>(null);
  const [picker, setPicker] = useState<Selection | null>(null);
  // Keep the user's privacy choice when changing years or replaying a story.
  const [theme, setTheme] = useState(0);
  const [hide, setHide] = useState(false);
  const exit = () => {
    setStory(null);
    window.scrollTo(0, 0);
  };
  const launch = (wrapped: Wrapped, demo: boolean) => {
    setPicker(null);
    window.scrollTo(0, 0);
    setStory((prev) => ({ wrapped, demo, id: (prev?.id ?? 0) + 1 }));
  };
  const compare = (demo: boolean) => {
    setPicker({
      demo,
      years: demo ? demoYears(campaignYear(new Date())) : data.years,
      previous: story && 'years' in story.wrapped ? story.wrapped : undefined,
    });
  };
  return (
    <>
      {story ? (
        <Story
          key={story.id}
          wrapped={story.wrapped}
          poster={{ theme, hide, setTheme, setHide }}
          demo={story.demo}
          exit={exit}
          compare={story.demo || data.years.length > 1 ? () => compare(story.demo) : undefined}
          reset={() => {
            if (!story.demo) data.clear();
            setTheme(0);
            setHide(false);
            exit();
          }}
        />
      ) : (
        <Home data={data} launch={launch} compare={compare} choosing={!!picker} />
      )}
      {picker && (
        <YearPicker
          {...picker}
          close={() => setPicker(null)}
          start={(comparison) => launch(comparison, picker.demo)}
        />
      )}
    </>
  );
}
export default App;
