declare const wx: any
declare const App: any
declare const Page: any
declare const Component: any
declare const Behavior: any
declare const getApp: () => any
declare const getCurrentPages: () => any[]

interface IAppOption {
  globalData: {
    lang: 'zh-CN' | 'en'
    selectedDate: string
    handwritingResult?: any
  }
}
