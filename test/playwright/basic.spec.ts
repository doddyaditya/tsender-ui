import basicSetup from "../wallet-setup/basic.setup"
import { testWithSynpress } from "@synthetixio/synpress"
import { MetaMask, metaMaskFixtures } from "@synthetixio/synpress/playwright"

const test = testWithSynpress(metaMaskFixtures(basicSetup))
const { expect } = test

test("has title", async ({ page }) => {
    await page.goto("/")
    // Expect a title "to contain" a substring.
    await expect(page).toHaveTitle(/Tsender/)
})

test("should show a form when connected to a wallet, otherwise, not", async ({
    context,
    page,
    metamaskPage,
    extensionId,
}) => {
    await page.goto("/")
    // Expect a page "to contain" a substring.
    await expect(page.getByText("Please connect")).toBeVisible()

    const metamask = new MetaMask(context, metamaskPage, basicSetup.walletPassword, extensionId)
    await page.getByTestId("rk-connect-button").click()
    await page.getByTestId("rk-wallet-option-io.metamask").waitFor({
        state: "visible",
        timeout: 30000,
    })
    await page.getByTestId("rk-wallet-option-io.metamask").click()
    await metamask.connectToDapp()
})
