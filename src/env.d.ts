/// <reference types="vite/client" />
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  // eslint-disable-next-line no-restricted-syntax
  const component: DefineComponent<{}, {}, any>
  export default component
}
