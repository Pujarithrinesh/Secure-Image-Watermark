import { Route, Switch } from "wouter";
import Dashboard from "@/pages/dashboard";
import Patients from "@/pages/patients";
import Hospitals from "@/pages/hospitals";
import Records from "@/pages/records";
import Watermark from "@/pages/watermark";
import Verify from "@/pages/verify";
import NotFound from "@/pages/not-found";

export default function Routes() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/patients" component={Patients} />
      <Route path="/hospitals" component={Hospitals} />
      <Route path="/records" component={Records} />
      <Route path="/watermark" component={Watermark} />
      <Route path="/verify" component={Verify} />
      <Route component={NotFound} />
    </Switch>
  );
}
