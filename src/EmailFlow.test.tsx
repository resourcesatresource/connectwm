import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EmailFlow } from "./EmailFlow";
afterEach(() => {
  jest.restoreAllMocks();
});
test("requires explicit consent before reclaiming an address", async () => {
  const done = jest.fn();
  const reply = (data: object, ok = true) =>
    ({ ok, json: async () => data }) as Response;
  const send = jest
    .spyOn(global, "fetch")
    .mockResolvedValueOnce(reply({ challengeId: "ticket" }))
    .mockResolvedValueOnce(reply({ id: "confirmReclaim" }, false))
    .mockResolvedValueOnce(reply({ token: "new" }));
  render(
    <EmailFlow
      purpose="signup"
      signup={{ name: "New", email: "new@example.com", password: "password" }}
      done={done}
    />,
  );
  fireEvent.click(screen.getByText("Send code"));
  fireEvent.change(await screen.findByLabelText("Verification code"), {
    target: { value: "001234" },
  });
  expect(JSON.parse(String(send.mock.calls[0][1]?.body))).toEqual({
    email: "new@example.com",
    purpose: "signup",
  });
  fireEvent.click(screen.getByText("Verify and create account"));
  const confirm = await screen.findByText("Create separate account");
  expect(done).not.toHaveBeenCalled();
  fireEvent.click(confirm);
  await waitFor(() => expect(done).toHaveBeenCalledTimes(1));
  expect(JSON.parse(String(send.mock.calls[2][1]?.body))).toMatchObject({
    reclaim: true,
    code: "001234",
    challengeId: "ticket",
  });
});
test("asks for the password only when correcting the address", () => {
  render(
    <EmailFlow purpose="account" current="old@example.com" token="token" />,
  );
  expect(screen.queryByLabelText("Current password")).toBeNull();
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "correct@example.com" },
  });
  expect(screen.getByLabelText("Current password")).toBeRequired();
});

test("correcting an occupied address requires a second explicit confirmation", async () => {
  const done = jest.fn();
  const send = jest.spyOn(global, "fetch");
  for (const data of [
    { challengeId: "ticket" },
    { id: "confirmReclaim" },
    { token: "new" },
  ])
    send.mockResolvedValueOnce({
      ok: !data.id,
      json: async () => data,
    } as Response);
  render(
    <EmailFlow
      purpose="account"
      token="old"
      current="typo@example.com"
      done={done}
    />,
  );
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "correct@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Current password"), {
    target: { value: "original" },
  });
  fireEvent.click(screen.getByText("Send code"));
  fireEvent.change(await screen.findByLabelText("Verification code"), {
    target: { value: "001234" },
  });
  fireEvent.click(screen.getByText("Verify email"));
  const confirm = await screen.findByText("Claim address for this account");
  expect(done).not.toHaveBeenCalled();
  expect(JSON.parse(String(send.mock.calls[1][1]?.body))).not.toHaveProperty(
    "reclaim",
  );
  fireEvent.click(confirm);
  await waitFor(() => expect(done).toHaveBeenCalledTimes(1));
  expect(JSON.parse(String(send.mock.calls[2][1]?.body))).toEqual({
    purpose: "account",
    challengeId: "ticket",
    code: "001234",
    reclaim: true,
  });
});
