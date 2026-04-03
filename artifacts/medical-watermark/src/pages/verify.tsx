import { useState, useRef } from "react";
import { Layout } from "@/components/layout";
import { useListWatermarks, useVerifyWatermark } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Upload, ShieldCheck, AlertTriangle, Loader2, Image as ImageIcon, CheckCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function Verify() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [recordId, setRecordId] = useState<string>("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: records } = useListWatermarks();
  const verifyMutation = useVerifyWatermark();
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
      setResult(null);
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

  const handleVerify = async () => {
    if (!file || !preview || !recordId) {
      toast({ title: "Please select a record and upload an image", variant: "destructive" });
      return;
    }

    setIsVerifying(true);
    try {
      const response = await verifyMutation.mutateAsync({
        id: Number(recordId),
        data: {
          imageData: preview
        }
      });
      
      setResult(response);
      
      if (response.isAuthentic) {
        toast({ title: "Verification Successful", description: "The image is authentic and untampered.", className: "bg-success text-success-foreground border-success" });
      } else {
        toast({ title: "Verification Failed", description: "The image has been tampered with or is incorrect.", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error during verification", variant: "destructive" });
    } finally {
      setIsVerifying(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setPreview(null);
    setRecordId("");
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Layout>
      <div className="space-y-6 max-w-5xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Verify Watermark</h1>
          <p className="text-muted-foreground mt-1">Check medical image authenticity against secure zero-watermark records.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Original Record</CardTitle>
                <CardDescription>Select the watermark record to verify against.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label>Watermark Record</Label>
                  <Select value={recordId} onValueChange={setRecordId}>
                    <SelectTrigger data-testid="select-record">
                      <SelectValue placeholder="Select watermark record" />
                    </SelectTrigger>
                    <SelectContent>
                      {records?.map(r => (
                        <SelectItem key={r.id} value={r.id.toString()}>
                          {r.imageName} - {r.patientName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Image to Verify</CardTitle>
                <CardDescription>Upload the suspected or transmitted image.</CardDescription>
              </CardHeader>
              <CardContent>
                <div 
                  className={`border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${preview ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/50'}`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  data-testid="upload-area-verify"
                >
                  <input 
                    type="file" 
                    className="hidden" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/png, image/jpeg, .dcm"
                  />
                  
                  {preview ? (
                    <div className="relative w-full aspect-square max-h-[250px] flex items-center justify-center bg-black/5 rounded-md overflow-hidden">
                      <img src={preview} alt="Preview" className="max-w-full max-h-full object-contain" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                        <p className="text-white font-medium flex items-center"><Upload className="w-4 h-4 mr-2" /> Replace</p>
                      </div>
                    </div>
                  ) : (
                    <div className="py-8 flex flex-col items-center">
                      <div className="p-4 bg-primary/10 text-primary rounded-full mb-4">
                        <ImageIcon className="w-8 h-8" />
                      </div>
                      <p className="font-medium">Upload received image</p>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full" 
                  onClick={handleVerify} 
                  disabled={!file || !recordId || isVerifying || !!result}
                  data-testid="btn-verify"
                >
                  {isVerifying ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Verifying Signature...</>
                  ) : (
                    <><ShieldCheck className="w-4 h-4 mr-2" /> Verify Authenticity</>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className={`h-full border-2 ${
              !result ? 'border-transparent bg-muted/20' : 
              result.isAuthentic ? 'border-success bg-success/5' : 'border-destructive bg-destructive/5'
            }`}>
              <CardHeader>
                <CardTitle className="text-lg">Verification Analysis</CardTitle>
                <CardDescription>
                  {result ? "Comparison against original secure zero-watermark completed." : "Awaiting verification."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {result ? (
                  <div className="space-y-8 flex flex-col items-center justify-center py-4">
                    <div className={`w-32 h-32 rounded-full flex items-center justify-center ${result.isAuthentic ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'}`}>
                      {result.isAuthentic ? (
                        <CheckCircle className="w-16 h-16" />
                      ) : (
                        <AlertTriangle className="w-16 h-16" />
                      )}
                    </div>
                    
                    <div className="text-center space-y-2">
                      <h3 className={`text-2xl font-bold ${result.isAuthentic ? 'text-success' : 'text-destructive'}`}>
                        {result.isAuthentic ? 'Authentic' : 'Tampered'}
                      </h3>
                      <p className="text-muted-foreground font-medium">{result.message}</p>
                    </div>

                    <div className="w-full space-y-4 pt-6 border-t border-border">
                      <div className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <Label className="text-muted-foreground">Similarity Score</Label>
                          <span className="font-bold">{(result.similarityScore * 100).toFixed(2)}%</span>
                        </div>
                        <Progress 
                          value={result.similarityScore * 100} 
                          className={`h-3 ${result.isAuthentic ? '[&>div]:bg-success' : '[&>div]:bg-destructive'}`} 
                        />
                      </div>
                      
                      <div className="bg-white/50 p-4 rounded-md border text-sm mt-4 text-muted-foreground">
                        {result.details}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-muted-foreground text-sm border-2 border-dashed border-border rounded-lg">
                    {isVerifying ? (
                      <div className="flex flex-col items-center">
                        <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
                        <p>Extracting CNN features and computing similarity...</p>
                      </div>
                    ) : (
                      "Select a record and upload an image to verify."
                    )}
                  </div>
                )}
              </CardContent>
              {result && (
                <CardFooter>
                  <Button variant="outline" className="w-full" onClick={resetForm}>
                    New Verification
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
