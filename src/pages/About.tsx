import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useEffect, useState } from "react";

const About = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-screen">
      <Header currentTime={currentTime} />
      <div className="container mx-auto px-4 py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>About AquaSync</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-muted-foreground">
            <p>
              AquaSync is a community-driven platform to report, monitor, and visualize
              ocean-related hazards across India. Our goal is to empower citizens,
              coastal residents, volunteers, and disaster managers with real-time
              information to improve preparedness and response.
            </p>
            <p>
              Users can submit reports with location, images, and categories (e.g. cyclones,
              rip currents, algal blooms). Reports appear instantly on the Home page and on an
              interactive map so everyone can stay informed.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Key Features</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-muted-foreground">
            <ul className="list-disc pl-5 space-y-2">
              <li>Real-time hazard reporting with images and geolocation</li>
              <li>Interactive map of India with hotspots and threat levels</li>
              <li>Multi-language interface (expandable)</li>
              <li>User roles and profiles for better coordination</li>
              <li>Report inappropriate or false information</li>
            </ul>
          </CardContent>
        </Card>

      </div>
    </div>
  );
};

export default About;
