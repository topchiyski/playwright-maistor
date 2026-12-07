import { useRoute, type Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import { defineComponent, h, nextTick, onMounted, watch } from 'vue';

import { drawDiagrams } from './mermaid-diagrams';
import './guide.css';

/** The default layout, plus the guide's diagrams: drawn on each page, and again on a theme switch. */
const guideLayout = defineComponent({
  name: 'GuideLayout',
  setup() {
    const route = useRoute();
    onMounted(() => {
      void drawDiagrams();
      new MutationObserver(() => {
        void drawDiagrams();
      }).observe(document.documentElement, { attributeFilter: ['class'] });
    });
    watch(
      () => route.path,
      () => {
        void nextTick(() => drawDiagrams());
      },
    );
    return () => h(DefaultTheme.Layout);
  },
});

const guideTheme: Theme = {
  extends: DefaultTheme,
  Layout: guideLayout,
};

export default guideTheme;
