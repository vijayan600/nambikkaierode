export type Slide={title:string;url:string;credit?:string;source_url?:string;license_url?:string};
export type StorySection={title:string;body:string;image?:string;credit?:string;source_url?:string;license_url?:string};
export type PlaceGuide={place_id:string;tagline:string;intro:string;slides:Slide[];sections:StorySection[];guidelines:string[];source_url:string;published:boolean};
export type ShopDetails={seller_id:string;description:string;images:Slide[];hours:string;specialities:string};
export type VisitorReview={id:string;place_id:string|null;seller_id:string|null;author_id:string;display_name:string;rating:number;body:string;image_url:string|null;status:string;created_at:string};
