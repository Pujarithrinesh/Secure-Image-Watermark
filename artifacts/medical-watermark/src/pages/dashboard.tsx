import { Layout } from "@/components/layout";
import { useGetDashboardStats, useGetRecentActivity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, Building2, Shield, ShieldCheck, Activity, FileCheck, AlertCircle, Clock } from "lucide-react";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activities, isLoading: activitiesLoading } = useGetRecentActivity();

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">System Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of the medical image zero-watermarking system.</p>
        </div>

        {statsLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-16 mb-1" />
                  <Skeleton className="h-3 w-32" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Patients</CardTitle>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-patients">{stats?.totalPatients || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Registered across all hospitals</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Partner Hospitals</CardTitle>
                <Building2 className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-hospitals">{stats?.totalHospitals || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Active medical centers</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Protected Images</CardTitle>
                <Shield className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-watermarks">{stats?.totalWatermarks || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Total watermarks generated</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Robustness</CardTitle>
                <Activity className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-success" data-testid="stat-robustness">
                  {stats?.averageRobustness ? (stats.averageRobustness * 100).toFixed(1) : 0}%
                </div>
                <p className="text-xs text-muted-foreground mt-1">System-wide attack resistance</p>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>System Activity</CardTitle>
              <CardDescription>Recent actions across the watermarking network.</CardDescription>
            </CardHeader>
            <CardContent>
              {activitiesLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center space-x-4">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-[250px]" />
                        <Skeleton className="h-4 w-[200px]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : activities?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No recent activity.</div>
              ) : (
                <div className="space-y-6">
                  {activities?.map((activity) => (
                    <div key={activity.id} className="flex items-center space-x-4">
                      <div className="bg-muted p-2 rounded-full">
                        {activity.action.includes('Generate') ? <Shield className="h-4 w-4 text-primary" /> : <FileCheck className="h-4 w-4 text-primary" />}
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-medium leading-none">
                          {activity.action} - <span className="text-muted-foreground">{activity.imageName}</span>
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {activity.patientName} at {activity.hospitalName}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs text-muted-foreground flex items-center">
                          <Clock className="mr-1 h-3 w-3" />
                          {format(new Date(activity.createdAt), "MMM d, h:mm a")}
                        </span>
                        {activity.status === 'verified' && <Badge variant="outline" className="text-success border-success/30 bg-success/10 text-[10px] px-1 py-0 h-4">Verified</Badge>}
                        {activity.status === 'tampered' && <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10 text-[10px] px-1 py-0 h-4">Tampered</Badge>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Verification Status</CardTitle>
              <CardDescription>Current state of verified records.</CardDescription>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-success/10 text-success mr-4">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Authentic Records</p>
                      <p className="text-2xl font-bold">{stats?.verifiedWatermarks || 0}</p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-warning/10 text-warning mr-4">
                      <AlertCircle className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Pending Verifications</p>
                      <p className="text-2xl font-bold">{stats?.pendingVerification || 0}</p>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-border">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-muted-foreground">Verification Rate</span>
                      <span className="font-medium">
                        {stats?.totalWatermarks ? Math.round(((stats?.verifiedWatermarks || 0) / stats.totalWatermarks) * 100) : 0}%
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-primary rounded-full h-2" 
                        style={{ width: `${stats?.totalWatermarks ? ((stats?.verifiedWatermarks || 0) / stats.totalWatermarks) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
