import React, { useState } from 'react';
import { FileDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { tripExportService } from '../../services/tripExportService';
import { Button } from '../common/Button';

export const ExportTripButton: React.FC<{ tripId: string }> = ({
  tripId,
}) => {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      await tripExportService.downloadPdf(tripId);
      toast.success('PDF downloaded.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to export PDF.'
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={exporting}
      onClick={handleExport}
    >
      <FileDown className="h-4 w-4 text-[#8B9B78]" />
      {exporting ? 'Exporting...' : 'Export PDF'}
    </Button>
  );
};
