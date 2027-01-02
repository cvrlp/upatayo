"use client";

import { Toast } from "@base-ui/react/toast";

const messages = Toast.createToastManager();

export function say(text: string) {
  messages.add({ description: text });
}

export function Messages() {
  return (
    <Toast.Provider toastManager={messages} limit={1}>
      <Toast.Portal>
        <Toast.Viewport className="fixed inset-x-4 bottom-22 z-20 mx-auto grid max-w-100 md:bottom-6">
          <MessageList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function MessageList() {
  const { toasts } = Toast.useToastManager();

  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className="col-start-1 row-start-1 rounded-2xl bg-black text-white shadow-[0_8px_30px_rgb(0_0_0/0.22)] transition duration-200 data-ending-style:translate-y-3 data-ending-style:opacity-0 data-limited:opacity-0 data-starting-style:translate-y-3 data-starting-style:opacity-0 motion-reduce:transition-none"
    >
      <Toast.Content className="flex items-center justify-between gap-4 py-2 pr-2 pl-5">
        <Toast.Description />
        <Toast.Close className="min-h-11 cursor-pointer rounded-full px-4 font-semibold outline-white hover:bg-white/15">
          Close
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}
