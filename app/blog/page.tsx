import { BlogIndex } from "@/components/blog-index"
import { postsForReaders } from "@/lib/blog-data"

// Rebuilt hourly so a finished sale or event drops behind current stories on its own
export const revalidate = 3600

export default function BlogPage() {
  return <BlogIndex order={postsForReaders().map((p) => p.slug)} />
}
