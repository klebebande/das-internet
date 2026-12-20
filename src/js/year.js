// The status bar shows the current year. Without scripts the copyright simply leaves the year out.
for (const footer of document.querySelectorAll('footer')) footer.dataset.year = new Date().getFullYear();
