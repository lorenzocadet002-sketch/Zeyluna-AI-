package com.zeyluna.pdfview

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** A PDF drawn with the system PdfRenderer; Android's WebView cannot show one. */
class ZeylunaPdfViewModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ZeylunaPdfView")

    View(ZeylunaPdfView::class) {
      Events("onLoadError")
      Prop("uri") { view: ZeylunaPdfView, uri: String -> view.load(uri) }
      OnViewDestroys { view: ZeylunaPdfView -> view.release() }
    }
  }
}
