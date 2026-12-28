import clsx from "clsx";

export default function LogoIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      aria-label={"Shop logo"}
      viewBox="0 0 24 28"
      {...props}
      className={clsx("h-4 w-4 fill-black dark:fill-white", props.className)}
    >
      <path d="M12 0s10 11.4 10 18a10 10 0 0 1-20 0C2 11.4 12 0 12 0Z" />
    </svg>
  );
}
