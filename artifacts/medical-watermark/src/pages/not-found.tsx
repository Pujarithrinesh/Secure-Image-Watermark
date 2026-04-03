import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <Layout>
      <div className="flex flex-col items-center justify-center h-[70vh] text-center px-4">
        <div className="bg-primary/10 text-primary p-6 rounded-full mb-6">
          <FileQuestion className="w-12 h-12" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">404 - Page Not Found</h1>
        <p className="text-muted-foreground max-w-md mb-8">
          The medical record or system page you're looking for doesn't exist or has been moved.
        </p>
        <Link href="/" className="inline-flex">
          <Button size="lg">Return to Dashboard</Button>
        </Link>
      </div>
    </Layout>
  );
}
