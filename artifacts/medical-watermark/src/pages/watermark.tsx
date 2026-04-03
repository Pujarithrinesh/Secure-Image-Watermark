import { useState, useRef } from "react";
import { Layout } from "@/components/layout";
import { 
  useListPatients, 
  useListHospitals,
  useCreateWatermark
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Upload, Image as ImageIcon, Shield, Loader2, Copy, CheckCircle2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function Watermark() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [patientId, setPatientId] = useState<string>("");
  const [hospitalId, setHospitalId] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: patients } = useListPatients();
  const { data: hospitals } = useListHospitals();
  const createMutation = useCreateWatermark();
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
      setResult(null); // Reset result on new file
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile && (droppedFile.type.startsWith('image/') || droppedFile.name.endsWith('.dcm'))) {
      setFile(droppedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(droppedFile);
      setResult(null);
    }
  };

  const handleGenerate = async () => {
    if (!file || !preview || !patientId || !hospitalId) {
      toast({ title: "Please fill all required fields", variant: "destructive" });
      return;
    }

    setIsProcessing(true);
    try {
      const response = await createMutation.mutateAsync({
        data: {
          imageName: file.name,
          imageType: file.type || 'application/dicom',
          imageData: preview,
          patientId: Number(patientId),
          hospitalId: Number(hospitalId)
        }
      });
      
      setResult(response);
      toast({ title: "Watermark generated successfully", className: "bg-success text-success-foreground border-success" });
    } catch (error) {
      toast({ title: "Failed to generate watermark", variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setPreview(null);
    setPatientId("");
    setHospitalId("");
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} copied to clipboard` });
  };

  const renderCNNFeatures = (featuresJson: string) => {
    try {
      const features = JSON.parse(featuresJson);
      // Take only first 20 features to show as a mini bar chart
      const displayFeatures = features.slice(0, 20);
      const maxVal = Math.max(...displayFeatures.map(Math.abs));
      
      return (
        <div className="flex items-end gap-1 h-12 mt-2 w-full bg-muted/30 p-2 rounded border border-border">
          {displayFeatures.map((val: number, idx: number) => {
            const height = maxVal === 0 ? 0 : (Math.abs(val) / maxVal) * 100;
            return (
              <div 
                key={idx} 
                className="flex-1 bg-primary/70 hover:bg-primary transition-colors rounded-t-sm"
                style={{ height: `${Math.max(5, height)}%` }}
                title={`Feature ${idx}: ${val.toFixed(4)}`}
              />
            );
          })}
        </div>
      );
    } catch (e) {
      return <div className="text-xs text-muted-foreground italic">Unable to parse features</div>;
    }
  };

  return (
    <Layout>
      <div className="space-y-6 max-w-5xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Generate Watermark</h1>
          <p className="text-muted-foreground mt-1">Embed invisible secure watermarks into medical imagery.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Image Upload</CardTitle>
                <CardDescription>Upload DICOM, PNG, or JPG medical image.</CardDescription>
              </CardHeader>
              <CardContent>
                <div 
                  className={`border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${preview ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/50'}`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  data-testid="upload-area"
                >
                  <input 
                    type="file" 
                    className="hidden" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/png, image/jpeg, .dcm"
                    data-testid="input-file"
                  />
                  
                  {preview ? (
                    <div className="relative w-full aspect-square max-h-[300px] flex items-center justify-center bg-black/5 rounded-md overflow-hidden">
                      <img src={preview} alt="Preview" className="max-w-full max-h-full object-contain" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                        <p className="text-white font-medium flex items-center"><Upload className="w-4 h-4 mr-2" /> Change Image</p>
                      </div>
                    </div>
                  ) : (
                    <div className="py-12 flex flex-col items-center">
                      <div className="p-4 bg-primary/10 text-primary rounded-full mb-4">
                        <ImageIcon className="w-8 h-8" />
                      </div>
                      <p className="font-medium">Click to upload or drag and drop</p>
                      <p className="text-sm text-muted-foreground mt-1">DICOM, PNG, JPG up to 10MB</p>
                    </div>
                  )}
                </div>
                {file && (
                  <div className="mt-4 flex items-center text-sm font-medium text-primary bg-primary/5 p-2 rounded">
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Link Metadata</CardTitle>
                <CardDescription>Associate this image with patient and hospital records.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Patient</Label>
                  <Select value={patientId} onValueChange={setPatientId}>
                    <SelectTrigger data-testid="select-patient">
                      <SelectValue placeholder="Select patient" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients?.map(p => (
                        <SelectItem key={p.id} value={p.id.toString()}>{p.name} ({p.patientId})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Hospital</Label>
                  <Select value={hospitalId} onValueChange={setHospitalId}>
                    <SelectTrigger data-testid="select-hospital">
                      <SelectValue placeholder="Select hospital" />
                    </SelectTrigger>
                    <SelectContent>
                      {hospitals?.map(h => (
                        <SelectItem key={h.id} value={h.id.toString()}>{h.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full" 
                  onClick={handleGenerate} 
                  disabled={!file || !patientId || !hospitalId || isProcessing || !!result}
                  data-testid="btn-generate"
                >
                  {isProcessing ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing CNN...</>
                  ) : (
                    <><Shield className="w-4 h-4 mr-2" /> Generate Secure Watermark</>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className={`h-full border-2 ${result ? 'border-success bg-success/5' : 'border-transparent bg-muted/20'}`}>
              <CardHeader>
                <CardTitle className="text-lg">Watermark Result</CardTitle>
                <CardDescription>
                  {result ? "Secure watermark generated successfully." : "Results will appear here after processing."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {result ? (
                  <div className="space-y-6">
                    <div className="flex flex-col md:flex-row gap-6">
                      <div className="shrink-0 flex flex-col items-center space-y-2">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider">Verification QR</Label>
                        <div className="w-32 h-32 bg-white p-2 rounded-lg border shadow-sm">
                          <img src={result.qrCodeImage} alt="Verification QR Code" className="w-full h-full" />
                        </div>
                      </div>
                      
                      <div className="flex-1 space-y-4">
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider">Robustness Score</Label>
                          <div className="flex items-center gap-3">
                            <Progress value={result.robustnessScore * 100} className="h-2 flex-1 [&>div]:bg-success" />
                            <span className="font-mono font-bold text-success">{(result.robustnessScore * 100).toFixed(1)}%</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider">Feature Hash</Label>
                          <div className="flex items-center group">
                            <code className="text-xs bg-white/50 border px-2 py-1.5 rounded flex-1 truncate">{result.featureHash}</code>
                            <Button variant="ghost" size="icon" className="h-7 w-7 ml-1" onClick={() => handleCopy(result.featureHash, "Hash")}>
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground uppercase tracking-wider">Digital Signature</Label>
                          <div className="flex items-center group">
                            <code className="text-xs bg-white/50 border px-2 py-1.5 rounded flex-1 truncate">{result.watermarkSignature}</code>
                            <Button variant="ghost" size="icon" className="h-7 w-7 ml-1" onClick={() => handleCopy(result.watermarkSignature, "Signature")}>
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1 pt-4 border-t border-border">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider">Extracted CNN Features</Label>
                      {renderCNNFeatures(result.cnnFeatures)}
                    </div>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-muted-foreground text-sm border-2 border-dashed border-border rounded-lg">
                    {isProcessing ? (
                      <div className="flex flex-col items-center">
                        <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
                        <p>Extracting CNN features and generating zero-watermark...</p>
                      </div>
                    ) : (
                      "Awaiting image processing..."
                    )}
                  </div>
                )}
              </CardContent>
              {result && (
                <CardFooter>
                  <Button variant="outline" className="w-full" onClick={resetForm} data-testid="btn-reset">
                    Process Another Image
                  </Button>
                </CardFooter>
              )}
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
