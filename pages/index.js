import Head from "next/head";
import { Source_Serif_4 } from "next/font/google";
import AcademicHome from "../src/academic/AcademicHome";

const serif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

export default function Home(props) {
  return (
    <>
      <Head>
        <title>Rayane Tayache</title>
        <meta
          name="description"
          content="Rayane Tayache, MSc student in Data Science at the University of Strasbourg, working on early text classification at ICube Laboratory."
        />
      </Head>
      <div className={serif.variable}>
        <AcademicHome {...props} />
      </div>
    </>
  );
}
