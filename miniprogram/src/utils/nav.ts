/** Removes WeChat's native "back to home" button on custom tab roots. */
export function hideHomeButton(): void {
  try {
    if (wx.hideHomeButton) wx.hideHomeButton()
  } catch (e) {
    /* cosmetic only */
  }
}
