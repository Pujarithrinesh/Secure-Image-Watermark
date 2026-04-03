import { useState } from "react";
import { Layout } from "@/components/layout";
import { useListWatermarks } from "@workspace/api-client-react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Shield, ShieldAlert, Clock, Copy, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";

export default function Records() {
  const [patientIdFilter, setPatientIdFilter] = useState<number | undefined>();
  const [hospitalIdFilter, setHospitalIdFilter] = useState<number | undefined>();
  
  const { data: records, isLoading } = useListWatermarks({
    patientId: patientIdFilter,
    hospitalId: hospitalIdFilter
  });
  
  const { toast } = useToast();

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${type} copied to clipboard` });
  };

  const renderStatus = (status: string) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-success/10 text-success border-success/20 hover:bg-success/20"><Shield className="w-3 h-3 mr-1" /> Verified</Badge>;
      case 'tampered':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20"><ShieldAlert className="w-3 h-3 mr-1" /> Tampered</Badge>;
      default:
        return <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20"><Clock className="w-3 h-3 mr-1" /> Pending</Badge>;
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Watermark Records</h1>
          <p className="text-muted-foreground mt-1">Audit log of all protected medical images.</p>
        </div>

        <div className="bg-card border border-border rounded-md shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Image / QR</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Hospital</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Robustness</TableHead>
                <TableHead>Signatures</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-12 w-12 rounded" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  </TableRow>
                ))
              ) : records?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                    No watermark records found.
                  </TableCell>
                </TableRow>
              ) : (
                records?.map((record) => (
                  <TableRow key={record.id} data-testid={`row-record-${record.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {record.qrCodeImage && (
                          <div className="w-12 h-12 border border-border bg-white rounded p-0.5 shrink-0">
                            <img src={record.qrCodeImage} alt="QR Code" className="w-full h-full object-contain" />
                          </div>
                        )}
                        <div className="text-sm font-medium truncate max-w-[120px]">{record.imageName}</div>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium text-sm">{record.patientName}</TableCell>
                    <TableCell className="text-sm">{record.hospitalName}</TableCell>
                    <TableCell>{renderStatus(record.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={record.robustnessScore * 100} className="w-16 h-2" />
                        <span className="text-xs text-muted-foreground">{(record.robustnessScore * 100).toFixed(0)}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center group cursor-pointer" onClick={() => handleCopy(record.featureHash, "Hash")}>
                          <span className="text-xs font-mono bg-muted px-1 py-0.5 rounded truncate max-w-[100px]" title="Feature Hash">
                            {record.featureHash.substring(0, 12)}...
                          </span>
                          <Copy className="w-3 h-3 ml-1 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <div className="flex items-center group cursor-pointer" onClick={() => handleCopy(record.watermarkSignature, "Signature")}>
                          <span className="text-xs font-mono bg-muted px-1 py-0.5 rounded truncate max-w-[100px]" title="Watermark Signature">
                            {record.watermarkSignature.substring(0, 12)}...
                          </span>
                          <Copy className="w-3 h-3 ml-1 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {format(new Date(record.createdAt), "MMM d, yyyy")}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layout>
  );
}
