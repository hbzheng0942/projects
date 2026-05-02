/// <reference types="vite/client" />

declare module 'fit-file-parser' {
  interface FitParserOptions {
    force?: boolean
    speedUnit?: string
    lengthUnit?: string
    temperatureUnit?: string
    elapsedRecordField?: boolean
    mode?: string
  }

  class FitParser {
    constructor(options?: FitParserOptions)
    parse(buffer: ArrayBuffer): unknown
  }

  export default FitParser
}
