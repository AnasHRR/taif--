/** خطأ مزوّد الذكاء الاصطناعي — يُسجَّل على الخادم ولا تُسرَّب تفاصيله للعميل */
export class ProviderRequestError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ProviderRequestError";
    this.status = status;
  }
}
