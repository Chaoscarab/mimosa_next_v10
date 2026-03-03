interface LinkedinSearchParameter {
  object: "LinkedinSearchParameter";
  title: string;
  id: string;
}

interface LinkedinSearchParametersList {
  object: "LinkedinSearchParametersList";
  items: LinkedinSearchParameter[];
  paging: {
    page_count: number;
  };
}