import { useState } from "react";
import { Layout } from "@/components/layout";
import { 
  useListHospitals, 
  useCreateHospital, 
  useUpdateHospital, 
  useDeleteHospital,
  getListHospitalsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Edit2, Trash2, MapPin } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function Hospitals() {
  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingHospital, setEditingHospital] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: hospitals, isLoading } = useListHospitals({ search });

  const createMutation = useCreateHospital();
  const updateMutation = useUpdateHospital();
  const deleteMutation = useDeleteHospital();

  const handleOpenDialog = (hospital = null) => {
    setEditingHospital(hospital);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingHospital(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      hospitalCode: formData.get("hospitalCode") as string,
      type: formData.get("type") as string,
      address: formData.get("address") as string,
      city: formData.get("city") as string,
      state: formData.get("state") as string,
      country: formData.get("country") as string,
      pincode: formData.get("pincode") as string,
      phone: formData.get("phone") as string,
      email: formData.get("email") as string,
      specializations: formData.get("specializations") as string,
      latitude: formData.get("latitude") ? Number(formData.get("latitude")) : undefined,
      longitude: formData.get("longitude") ? Number(formData.get("longitude")) : undefined,
      totalBeds: formData.get("totalBeds") ? Number(formData.get("totalBeds")) : undefined,
    };

    try {
      if (editingHospital) {
        await updateMutation.mutateAsync({ id: editingHospital.id, data });
        toast({ title: "Hospital updated successfully" });
      } else {
        await createMutation.mutateAsync({ data });
        toast({ title: "Hospital created successfully" });
      }
      queryClient.invalidateQueries({ queryKey: getListHospitalsQueryKey() });
      handleCloseDialog();
    } catch (error) {
      toast({ title: "Error saving hospital", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this hospital?")) {
      try {
        await deleteMutation.mutateAsync({ id });
        toast({ title: "Hospital deleted successfully" });
        queryClient.invalidateQueries({ queryKey: getListHospitalsQueryKey() });
      } catch (error) {
        toast({ title: "Error deleting hospital", variant: "destructive" });
      }
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Hospitals</h1>
            <p className="text-muted-foreground mt-1">Manage partner hospitals and medical centers.</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <Button onClick={() => handleOpenDialog()} data-testid="btn-add-hospital">
              <Plus className="mr-2 h-4 w-4" /> Add Hospital
            </Button>
            <DialogContent className="max-w-3xl">
              <DialogHeader>
                <DialogTitle>{editingHospital ? "Edit Hospital" : "Add New Hospital"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Hospital Name</Label>
                    <Input id="name" name="name" defaultValue={editingHospital?.name} required data-testid="input-hospital-name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hospitalCode">Hospital Code</Label>
                    <Input id="hospitalCode" name="hospitalCode" defaultValue={editingHospital?.hospitalCode} required data-testid="input-hospital-code" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="type">Type</Label>
                    <Select name="type" defaultValue={editingHospital?.type}>
                      <SelectTrigger data-testid="select-hospital-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Multi-Specialty">Multi-Specialty</SelectItem>
                        <SelectItem value="Government">Government</SelectItem>
                        <SelectItem value="Private">Private</SelectItem>
                        <SelectItem value="Clinic">Clinic</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="specializations">Specializations</Label>
                    <Input id="specializations" name="specializations" defaultValue={editingHospital?.specializations} required placeholder="e.g. Cardiology, Neurology" data-testid="input-hospital-spec" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input id="phone" name="phone" defaultValue={editingHospital?.phone} required data-testid="input-hospital-phone" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" name="email" type="email" defaultValue={editingHospital?.email} required data-testid="input-hospital-email" />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="address">Address</Label>
                    <Input id="address" name="address" defaultValue={editingHospital?.address} required data-testid="input-hospital-address" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input id="city" name="city" defaultValue={editingHospital?.city} required data-testid="input-hospital-city" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input id="state" name="state" defaultValue={editingHospital?.state} required data-testid="input-hospital-state" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="country">Country</Label>
                    <Input id="country" name="country" defaultValue={editingHospital?.country || "India"} required data-testid="input-hospital-country" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pincode">Pincode</Label>
                    <Input id="pincode" name="pincode" defaultValue={editingHospital?.pincode} required data-testid="input-hospital-pincode" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="latitude">Latitude (Optional)</Label>
                    <Input id="latitude" name="latitude" type="number" step="any" defaultValue={editingHospital?.latitude} data-testid="input-hospital-lat" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="longitude">Longitude (Optional)</Label>
                    <Input id="longitude" name="longitude" type="number" step="any" defaultValue={editingHospital?.longitude} data-testid="input-hospital-lng" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="totalBeds">Total Beds (Optional)</Label>
                    <Input id="totalBeds" name="totalBeds" type="number" defaultValue={editingHospital?.totalBeds} data-testid="input-hospital-beds" />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={handleCloseDialog}>Cancel</Button>
                  <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="btn-save-hospital">
                    {editingHospital ? "Save Changes" : "Add Hospital"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex items-center space-x-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search hospitals..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="input-search-hospitals"
            />
          </div>
        </div>

        <div className="bg-card border border-border rounded-md shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Code</TableHead>
                <TableHead>Hospital Name</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : hospitals?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No hospitals found.
                  </TableCell>
                </TableRow>
              ) : (
                hospitals?.map((hospital) => (
                  <TableRow key={hospital.id} data-testid={`row-hospital-${hospital.id}`}>
                    <TableCell className="font-mono text-xs">{hospital.hospitalCode}</TableCell>
                    <TableCell>
                      <div className="font-medium">{hospital.name}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[200px]">{hospital.specializations}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{hospital.city}, {hospital.state}</div>
                      {hospital.latitude && hospital.longitude && (
                        <a 
                          href={`https://maps.google.com/?q=${hospital.latitude},${hospital.longitude}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-xs text-primary flex items-center hover:underline mt-0.5"
                        >
                          <MapPin className="h-3 w-3 mr-1" />
                          View Map
                        </a>
                      )}
                    </TableCell>
                    <TableCell>{hospital.type}</TableCell>
                    <TableCell className="text-sm">
                      <div>{hospital.phone}</div>
                      <div className="text-muted-foreground text-xs">{hospital.email}</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(hospital)} data-testid={`btn-edit-${hospital.id}`}>
                          <Edit2 className="h-4 w-4 text-muted-foreground hover:text-primary" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(hospital.id)} data-testid={`btn-delete-${hospital.id}`}>
                          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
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
