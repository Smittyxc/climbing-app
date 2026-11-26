import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const NotFoundPage: React.FC = () => {
  return (
    <div className="w-full min-h-screen gap-4 flex flex-col items-center justify-center">
      <h1 className="header-text">Whoops! This page doesn't exist.</h1>
      <Button className="w-fit">
        <Link to="/home">Go back to Home</Link>
      </Button>
    </div>
  );
};

export default NotFoundPage;
