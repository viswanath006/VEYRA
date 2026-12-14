import { protectedApiClient } from './api';

export const tripExportService = {
  async downloadPdf(tripId: string): Promise<void> {
    const resp = await protectedApiClient.get(
      `/trips/${encodeURIComponent(tripId)}/export/pdf`,
      { responseType: 'blob' }
    );
    const blob = new Blob([resp.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `veyra-trip-${tripId.slice(0, 8)}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
