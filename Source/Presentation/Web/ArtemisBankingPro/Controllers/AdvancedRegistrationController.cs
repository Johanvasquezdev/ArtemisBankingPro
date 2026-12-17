using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using ABP.Core.Application.Interfaces.Services;

namespace ArtemisBankingPro.Controllers;

public class AdvancedRegistrationController : Controller
{
    private readonly IWebHostEnvironment _environment;
    private readonly IOcrService _ocrService;
    private readonly ISmsService _smsService;
    private readonly IWebAuthnService _webAuthnService;

    public AdvancedRegistrationController(IOcrService ocrService, ISmsService smsService, IWebAuthnService webAuthnService, IWebHostEnvironment environment)
    {
        _environment = environment;
        _ocrService = ocrService;
        _smsService = smsService;
        _webAuthnService = webAuthnService;
    }

    public override void OnActionExecuting(ActionExecutingContext context)
    {
        if (!_environment.IsDevelopment() && !_environment.IsEnvironment("Preview"))
        {
            context.Result = RedirectToAction("Register", "Account");
        }
    }

    // Step 1: Basic Info & Cedula Upload
    public IActionResult Step1() => View();

    [HttpPost]
    public async Task<IActionResult> Step1(string? cedula, IFormFile? idPhoto)
    {
        ViewData["Cedula"] = cedula;
        if (cedula is null || System.Text.RegularExpressions.Regex.Replace(cedula, "[^0-9]", "").Length != 11)
        {
            ModelState.AddModelError(nameof(cedula), "Escribe los 11 dígitos de la cédula.");
            return View();
        }

        if (idPhoto is null || idPhoto.Length == 0 || idPhoto.Length > 10 * 1024 * 1024)
        {
            ModelState.AddModelError(nameof(idPhoto), "Adjunta una imagen de hasta 10 MB.");
            return View();
        }

        if (!await _ocrService.ValidateCedulaMatchAsync(idPhoto.FileName, cedula))
        {
            ModelState.AddModelError(string.Empty, "No pudimos verificar la cédula. Si estás probando la demostración, usa la cédula de ejemplo.");
            return View();
        }

        return RedirectToAction("Step2");
    }

    // Step 2: SMS OTP
    public IActionResult Step2() => View();

    [HttpPost]
    public async Task<IActionResult> Step2(string phone)
    {
        await _smsService.SendOtpAsync(phone, "123456");
        return RedirectToAction("Step3");
    }

    // Step 3: Biometrics
    public IActionResult Step3() => View();

    [HttpPost]
    public IActionResult Step3(string credentialInfo)
    {
        // WebAuthn logic here
        return RedirectToAction("Complete");
    }

    public IActionResult Complete() => View();
}
